# 이어받기 (2027-01-01)

앱: 물풍선 대작전 (웹 v0.7.0). 폴더 이름 new-app은 임시.
GitHub allback100/water-balloon, main 에 올리면 Pages 자동 반영: https://allback100.github.io/water-balloon/

- 규칙 `logic.js`, 화면·입력 `main.js`, 그림 그리기 `art.js`, 이미지 `assets/`(GPT 제작, 규격 `ASSET_BRIEF.md`), 꾸밈 `theme.css`, 설정 `settings.js`
- 이미지 원본과 시안은 `design/`(용량이 커서 GitHub에는 올리지 않음)
- 검사: `node test.js` / 실행: `node serve.js` → http://localhost:5191
- 파일을 고쳐 올릴 때 `index.html`과 `art.js`의 `?v=` 숫자를 함께 올린다(옛 파일이 섞이지 않게)
- 디자인 방향: 유아틱하지 않게, 성인 선수·리조트 풀장 스타일(사용자 요청)
- 0.4.0: 단계 사이 강화 6종(PERKS), 3단계마다 대장전, 해변 바람, 밤 물기둥, 4초 안 연속 맞히기
- 0.5.0: 나라 6곳(NATIONS, 고유 기능 하나씩, 이긴 횟수로 1~5레벨, 대장 2승), 선수 4명 중 세 자리 고르기. 저장 키 waterballoon-team-v1
- 0.6.0: 난이도 3단계(LEVELS), 상대 나라(rivalOf, 네 단계마다 레벨 상승), 선수별 능력(mate). 상대 한국은 던지는 간격이 짧아짐(의도)
- 0.6.1: 사용자가 보통이 너무 쉽다고 해서 보통과 어려움의 상대를 강화(쉬움은 그대로)
- 0.7.0: GPT 전체 점검 반영. 이어하기(waterballoon-run-v1, 단계 시작과 강화 선택 때 저장, 지면 삭제), 누르고 있으면 충전되는 대로 모으기, 조준 표시(aim)는 실제 범위와 방벽에 막힘을 보여 줌, 일반전 상대 HP 증가(11단계부터)와 13~18단계 상대 수 완화, 대장 HP는 조금 늘림, 앱은 캐시에 없는 파일을 인터넷에서 받음
- GPT 검증에서 남긴 것: 지는 도중 앱을 끄면 그 단계를 다시 할 수 있음, 승수 저장 뒤 이어하기 저장만 실패하면 1승이 중복될 수 있음, 세 갈래와 바람으로 풍선이 화면 옆으로 나갈 수 있음, 캔버스 글자는 글자 크기 설정을 따르지 않음, 두 탭을 동시에 켜면 나중에 저장한 승수만 남음, 저장이 막혀도 안내가 없음, 팀원이 겹치면 골라 잡기 어려움, 초당 20프레임 미만이면 게임 전체가 느려짐, 물기둥으로 쓰러진 상대도 점수를 줌
- 남은 작업: 실제 폰에서 손맛·난이도·소리·진동 확인
- 안드로이드 앱: `android-app/`(웹 주소를 여는 Expo 껍데기, io.github.allback100.waterballoon). 이 폴더가 바뀌어 main 에 올라가면 Actions가 APK를 만들어 Releases에 올린다.
  받는 주소: https://github.com/allback100/water-balloon/releases/latest/download/water-balloon.apk (개인 설치용 서명. 플레이 스토어용 AAB와 업로드 키는 아직 없음)
