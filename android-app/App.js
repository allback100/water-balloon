// 물풍선 대작전 안드로이드 앱: 웹 주소의 게임을 전체 화면으로 보여 주는 껍데기.
// 웹을 고쳐 GitHub에 올리면 앱도 바로 바뀐다. 이 폴더를 바꿀 때만 새로 빌드한다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const HOME = 'https://allback100.github.io/water-balloon/';
const START = '#0c2233';

// 웹의 화면색(theme-color)이 바뀌면 앱의 위쪽 막대 색도 맞춘다
const WATCH_THEME = `(function(){
  function send(){var m=document.querySelector('meta[name=theme-color]');
    if(m&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'theme',color:m.content}))}
  addEventListener('settingschange',send);send();
})();true;`;
// 뒤로 가기: 설정을 닫거나 게임을 멈춘다. 더 할 일이 없으면 앱을 나간다
const BACK = `if(!(window.gameApp&&window.gameApp.back()))window.ReactNativeWebView.postMessage('{"type":"exit"}');true;`;

function isDark(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return true;
  const [r, g, b] = m.slice(1).map(x => parseInt(x, 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 128;
}

function Main() {
  const web = useRef(null);
  const loaded = useRef(false);
  const [color, setColor] = useState(START);
  const [offline, setOffline] = useState(false); // 인터넷이 없으면 저장해 둔 화면으로 연다
  const [failed, setFailed] = useState(false);
  const [key, setKey] = useState(0);
  const reopen = useCallback(() => { loaded.current = false; setKey(k => k + 1); }, []);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!loaded.current || !web.current) return false;
      web.current.injectJavaScript(BACK);
      return true;
    });
    const state = AppState.addEventListener('change', s => {
      if (s !== 'active') web.current?.injectJavaScript('window.gameApp&&window.gameApp.pause();true;');
    });
    return () => { back.remove(); state.remove(); };
  }, []);

  const onMessage = useCallback(e => {
    let m; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m?.type === 'theme' && typeof m.color === 'string') setColor(m.color);
    if (m?.type === 'exit') BackHandler.exitApp();
  }, []);

  const onError = () => {
    loaded.current = false;
    if (offline) setFailed(true); else { setOffline(true); reopen(); }
  };
  const retry = () => { setFailed(false); setOffline(false); reopen(); };
  const inApp = url => url.startsWith(HOME) || url.startsWith('about:');

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: color }]}>
      <StatusBar style={isDark(color) ? 'light' : 'dark'} />
      {failed ? (
        <View style={styles.center}>
          <Text style={[styles.title, isDark(color) && styles.light]}>게임을 열지 못했어요</Text>
          <Text style={[styles.sub, isDark(color) && styles.light]}>처음 한 번은 인터넷이 연결되어 있어야 해요.{'\n'}와이파이나 데이터를 켠 뒤 다시 눌러 주세요.</Text>
          <Pressable style={styles.btn} onPress={retry} accessibilityRole="button"><Text style={styles.btnText}>다시 열기</Text></Pressable>
        </View>
      ) : (
        <WebView
          key={key}
          ref={web}
          source={{ uri: HOME }}
          style={[styles.fill, { backgroundColor: color }]}
          textZoom={100}
          cacheMode={offline ? 'LOAD_CACHE_ELSE_NETWORK' : 'LOAD_DEFAULT'}
          domStorageEnabled
          allowFileAccess={false}
          overScrollMode="never"
          injectedJavaScript={WATCH_THEME}
          onMessage={onMessage}
          onLoad={() => { loaded.current = true; }}
          onShouldStartLoadWithRequest={r => { if (inApp(r.url)) return true; Linking.openURL(r.url).catch(() => {}); return false; }}
          onError={onError}
          onRenderProcessGone={reopen}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: '700', color: '#10243a', marginBottom: 12 },
  sub: { fontSize: 16, lineHeight: 24, color: '#10243a', textAlign: 'center', marginBottom: 24 },
  light: { color: '#ffffff' },
  btn: { minHeight: 48, paddingHorizontal: 28, borderRadius: 10, backgroundColor: '#ff9a3c', justifyContent: 'center' },
  btnText: { color: '#10243a', fontSize: 17, fontWeight: '700' },
});
