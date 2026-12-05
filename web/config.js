// Sepolia 테스트넷에 배포된 StudyDepositToken, StudyAttendanceSBT, StudyEscrow.
// createStudy는 2명 이상 6명 이하를 받는다.
window.APP_CONFIG = {
  "network": "sepolia",
  "chainId": 11155111,
  "readRpcs": [
    "https://ethereum-sepolia-rpc.publicnode.com",
    "https://1rpc.io/sepolia",
    "https://sepolia.drpc.org"
  ],
  "sdt": "0x9E61CEDB16fbFeeadf0E3e7C472dE22BA449CD02",
  "sbt": "0xB563982C4f12e9e95B7708B2638158971709A39b",
  "escrow": "0xD6233a22f350Eb17864e5d4ecB27ebaa0f8F8839",
  "config": {
    "perRound": "5000000000000000000000",
    "depositAmount": "35000000000000000000000",
    "rounds": 7,
    "threshold": 3,
    "depositWindow": 259200,
    "lateWindow": 86400,
    "attestWindow": 172800,
    "votingPeriod": 86400,
    "finalizeDelay": 604800
  }
};
