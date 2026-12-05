import { network } from "hardhat";

const SEPOLIA_CHAIN_ID = 11155111n;
const TOKEN_ADDRESS = "0x9E61CEDB16fbFeeadf0E3e7C472dE22BA449CD02";

const { ethers } = await network.create();
const [deployer] = await ethers.getSigners();
const chainId = (await ethers.provider.getNetwork()).chainId;

if (chainId !== SEPOLIA_CHAIN_ID) {
  throw new Error(`Sepolia(chainId ${SEPOLIA_CHAIN_ID})가 아닙니다. 현재 chainId=${chainId}`);
}

console.log("Deployer:", deployer.address);
console.log("StudyDepositToken   ", TOKEN_ADDRESS);

const sbt = await ethers.deployContract("StudyAttendanceSBT");
await sbt.waitForDeployment();
const sbtAddress = await sbt.getAddress();

const escrow = await ethers.deployContract("StudyEscrow", [TOKEN_ADDRESS, sbtAddress]);
await escrow.waitForDeployment();
const escrowAddress = await escrow.getAddress();

const minterTx = await sbt.setMinter(escrowAddress);
await minterTx.wait();

if ((await sbt.escrow()) !== escrowAddress) {
  throw new Error("StudyAttendanceSBT minter가 StudyEscrow에 연결되지 않았습니다.");
}
if ((await escrow.token()) !== TOKEN_ADDRESS) {
  throw new Error("StudyEscrow가 기존 SDT에 연결되지 않았습니다.");
}
if ((await escrow.status()) !== 0n) {
  throw new Error("새 에스크로가 빈 상태가 아닙니다.");
}

console.log("StudyAttendanceSBT  ", sbtAddress);
console.log("StudyEscrow         ", escrowAddress);
