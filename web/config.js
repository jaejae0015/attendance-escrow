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
  "sbt": "0x00F776c8B204CB7AdA54377dEF6b7D57a4FFB4F3",
  "escrow": "0x658c68B026bD72e4cdF970cE7D54dC8bE1CDD407",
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
