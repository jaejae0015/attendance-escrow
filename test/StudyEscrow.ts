import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("배포된 컨트랙트 형태", function () {
  it("토큰, 출석 배지, 에스크로가 연결되고 스터디 생성 전 상태는 0이다", async function () {
    const [deployer, a, b, c, d, e, f] = await ethers.getSigners();
    const token = await ethers.deployContract("StudyDepositToken");
    const sbt = await ethers.deployContract("StudyAttendanceSBT");
    const escrow = await ethers.deployContract("StudyEscrow", [await token.getAddress(), await sbt.getAddress()]);
    await (await sbt.setMinter(await escrow.getAddress())).wait();

    expect(await escrow.status()).to.equal(0n);
    expect(await escrow.token()).to.equal(await token.getAddress());
    expect(await escrow.sbt()).to.equal(await sbt.getAddress());
    expect(await sbt.escrow()).to.equal(await escrow.getAddress());

    await (await token.connect(a).faucet()).wait();
    expect(await token.balanceOf(a.address)).to.equal(await token.FAUCET_AMOUNT());

    await (await escrow.createStudy([a.address, b.address, c.address, d.address, e.address, f.address])).wait();
    expect(await escrow.status()).to.equal(1n);
    const overview = await escrow.getStudyOverview();
    expect(overview.depositToken).to.equal(await token.getAddress());
    expect(overview.attendanceSbt).to.equal(await sbt.getAddress());
    expect(overview.memberAccounts[0]).to.equal(a.address);
    expect(overview.memberAccounts.length).to.equal(6);
    expect(await escrow.attestThreshold()).to.equal(3n);
    expect(await escrow.walletYes()).to.equal(4n);
  });

  it("2명으로도 스터디를 만들고, 1명이나 7명은 거절한다", async function () {
    const [, a, b, c, d, e, f, g] = await ethers.getSigners();
    const token = await ethers.deployContract("StudyDepositToken");
    const sbt = await ethers.deployContract("StudyAttendanceSBT");
    const escrow = await ethers.deployContract("StudyEscrow", [await token.getAddress(), await sbt.getAddress()]);

    await expect(escrow.createStudy([a.address])).to.be.revertedWithCustomError(escrow, "InvalidRoster");
    await expect(escrow.createStudy([a.address, b.address, c.address, d.address, e.address, f.address, g.address]))
      .to.be.revertedWithCustomError(escrow, "InvalidRoster");

    await (await escrow.createStudy([a.address, b.address])).wait();
    expect(await escrow.memberCount()).to.equal(2n);
    expect(await escrow.status()).to.equal(1n);
    expect(await escrow.attestThreshold()).to.equal(1n);
    expect(await escrow.walletYes()).to.equal(2n);
    const members = await escrow.getMembers();
    expect(members).to.deep.equal([a.address, b.address]);
  });

  it("확인 마감 전에도 회차 정산이 된다", async function () {
    const [, a, b] = await ethers.getSigners();
    const token = await ethers.deployContract("StudyDepositToken");
    const sbt = await ethers.deployContract("StudyAttendanceSBT");
    const escrow = await ethers.deployContract("StudyEscrow", [await token.getAddress(), await sbt.getAddress()]);
    await (await sbt.setMinter(await escrow.getAddress())).wait();
    await (await escrow.createStudy([a.address, b.address])).wait();

    const amount = await escrow.DEPOSIT_AMOUNT();
    for (const signer of [a, b]) {
      await (await token.connect(signer).faucet()).wait();
      await (await token.connect(signer).approve(await escrow.getAddress(), amount)).wait();
      await (await escrow.connect(signer).deposit()).wait();
    }
    expect(await escrow.status()).to.equal(2n);

    const now = BigInt((await ethers.provider.getBlock("latest"))!.timestamp);
    await (await escrow.connect(a).openRound(now + 3n * 86400n, now + 5n * 86400n)).wait();
    const readyAt = await escrow.settlementReadyAt(1);
    expect(readyAt).to.be.greaterThan(now);

    await (await escrow.connect(a).settleRound()).wait();
    expect((await escrow.getRound(1)).settled).to.equal(true);
  });
});
