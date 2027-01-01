# 디자인 요청 (GPT 담당)

앱: "물풍선 대작전" — 휴대폰 세로 화면용 물풍선 싸움 웹 게임. 아래 우리 팀 3명 vs 위 상대 팀.
분위기: 여름, 물놀이, 밝고 귀여움. 캐릭터·그림은 완전히 새로 만든 것만 (기존 게임 캐릭터 모방 금지). 외부 이미지·폰트·라이브러리 금지.

## 만들 파일 (이 두 개만. 다른 파일은 만들거나 고치지 말 것 — Claude가 동시에 작업 중)
1. `art.js` — 일반 script. `window.Art` 하나만 만든다. 모든 그림은 canvas 2D 코드.
2. `theme.css` — 게임 화면 UI 꾸밈.

## art.js 규격
논리 좌표 360 x 560 (확대는 호출자가 ctx.setTransform으로 처리). 함수마다 ctx.save/restore.
- `Art.background(ctx, {dark, t})` : 360x560 전체. 놀이터/수영장 마당 느낌. y=280 근처에 양 팀 경계. 캐릭터가 잘 보이게 차분하게.
- `Art.fighter(ctx, {x, y, team:'me'|'foe', wet:0|1|2|3, out:bool, stun:bool, charge:0..1, moving:bool, shield:bool, selected:bool, t, dark})` : (x,y)는 몸 중심. 판정 반지름 18, 그림은 폭 약 40·높이 약 52. me는 위를, foe는 아래(화면 쪽)를 봄. wet 1,2는 점점 젖은 표현, out은 물에 흠뻑 젖어 주저앉음, charge>0이면 풍선을 뒤로 젖힘. 팀은 색뿐 아니라 모양(모자 등)으로도 구분.
- `Art.balloon(ctx, {x, y, z, team, big:bool, t, dark})` : (x,y)는 지면 위치, z(0..60)는 높이. 그림자는 (x,y), 풍선은 (x,y-z). 반지름 8, big이면 13.
- `Art.splash(ctx, {x, y, p, r, dark})` : 물 터짐. p 0..1 진행, r 퍼지는 반지름.
- `Art.item(ctx, {x, y, kind:'big'|'shield'|'towel', t, dark})` : 반지름 14 아이템(큰 풍선, 우산, 수건).

## theme.css 규격
먼저 `settings.css`(색 변수 --page --card --ink --ink2 --line --soft --main --on-main --pick, 어두운 화면은 `:root[data-theme=dark]`)를 읽는다. 이 변수 값만 밝게/어둡게 각각 여름 느낌으로 다시 지정하고(명암비 4.5 이상), 아래 요소를 꾸민다. 크기는 rem, 버튼 높이 44px 이상. 배치(flex, position, 크기)는 Claude의 `layout.css`가 맡으므로 색·테두리·그림자·글꼴 굵기만.
`body`, `.bar`(상단 바), `.bar b`(점수 표시), `.btn`, `.btn.main`, `.sheet`(시작/일시정지/결과/설정 덮개 화면), `.panel`(덮개 안 카드), `.panel h1`, `#game`(canvas).
