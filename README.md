# attendance-escrow — 출석 보증금 에스크로

블록체인기술과응용 팀과제. 스터디 출석 보증금을 스마트컨트랙트 에스크로로 운영한다.

- 체인: Sepolia 테스트넷 / 컨트랙트: Hardhat 3 + Solidity 0.8.34 / 프론트: HTML + ethers.js / 호스팅: AWS Amplify (https://main.d2zloqwguvibwd.amplifyapp.com)
- 구상안: `팀과제_에스크로_개발구상안_v0.2_20261022.pdf` (OneDrive 학교 폴더)
- 필수 기능 7: 생성, 예치, 회차 열기, 증빙 해시 제출, 상호 확인, 정산, 취소·예치금 반환(cancelStudy)

## 폴더
| 폴더 | 내용 |
|---|---|
| contracts/ | StudyEscrow.sol(에스크로), StudyAttendanceSBT.sol(출석 SBT, ERC-5192), StudyDepositToken.sol(예치 토큰) |
| test/ | `test/StudyEscrow.ts`에 테스트 3개 (배포·연결, 인원 검증, 회차 정산) |
| scripts/ | deploy.ts (StudyDepositToken → StudyAttendanceSBT → StudyEscrow 배포 및 SBT minter 연결) |
| web/ | 모바일 웹 프론트. index.html + config.js/abi.js. 현재 공개 호스팅은 AWS Amplify |

## 실행
루트에는 `package.json`이 없으므로 Hardhat 실행은 `hh/` 기준이다.

```sh
cd hh
npm install
npm run compile
npm test                 # hh/test/ 기준 Hardhat 테스트
npm run deploy:sepolia   # Sepolia 배포, 환경변수 설정 필요
```

루트 `test/StudyEscrow.ts`와 `hh/test/`는 별도 경로이므로 테스트 수정 시 실행 대상도 확인한다. `scripts/deploy.ts`는 배포 주소를 출력하며, 프론트의 `web/config.js`와 ABI는 배포 결과에 맞춰 별도로 갱신한다.

## 환경변수
`.env.example`을 복사해 `.env`를 만든다. `.env`는 git에 올라가지 않는다.

## 프론트 보기
- 공개 주소: https://main.d2zloqwguvibwd.amplifyapp.com
- 호스팅: AWS Amplify. 기존 GitHub Pages용 `npm run deploy:pages` 안내는 현재 공개 사이트 배포 방식에 해당하지 않는다.
- 샘플 화면: 지갑 없이 상황별로 볼 수 있다. 주소 뒤에 `?sc=deposit|proof|attest|ready|settled|finished`, 화면은 `#home|deposit|proof|attest|settle|excuse|log`.
- 구성: `web/index.html`(구조), `web/styles.css`(디자인), `web/app.js`(동작). 공개 주소에서는 `config.js`가 테스트넷을 가리켜야 지갑 연결이 열린다.
- 로컬 프론트 확인: 저장소 루트에서 `python -m http.server 8080 --directory web` 실행 후 `http://localhost:8080`을 연다. 기본 설정은 Sepolia이며 지갑 거래도 Sepolia에서 이루어진다.
- 현재 `web/config.js`는 Sepolia 테스트넷(chainId 11155111)의 배포 주소를 사용한다.

