-- CreateEnum
CREATE TYPE "MissionCountry" AS ENUM ('THAILAND_BORDER', 'INDIA', 'SRI_LANKA', 'PHILIPPINES', 'NEPAL', 'AFRICA', 'TAIWAN_RURAL');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "VolunteerStatus" ADD VALUE 'UNCONFIRMED';
ALTER TYPE "VolunteerStatus" ADD VALUE 'CANCELLED';

-- DropIndex
DROP INDEX "Room_roomNumber_key";

-- AlterTable
ALTER TABLE "Announcement" ADD COLUMN     "audience" TEXT NOT NULL DEFAULT 'ALL',
ADD COLUMN     "imageCaptions" TEXT[],
ADD COLUMN     "imageUrls" TEXT[],
ADD COLUMN     "missionId" TEXT,
ADD COLUMN     "recipientIds" TEXT[];

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "audience" TEXT NOT NULL DEFAULT 'ALL',
ADD COLUMN     "missionId" TEXT,
ADD COLUMN     "recipientIds" TEXT[];

-- AlterTable
ALTER TABLE "Group" ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "missionId" TEXT,
ADD COLUMN     "startDate" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "PassportInfo" ADD COLUMN     "dateOfBirth" TIMESTAMP(3),
ALTER COLUMN "number" DROP NOT NULL,
ALTER COLUMN "nationality" DROP NOT NULL,
ALTER COLUMN "expiryDate" DROP NOT NULL;

-- AlterTable
ALTER TABLE "QA" ADD COLUMN     "answerImageCaptions" TEXT[],
ADD COLUMN     "answerImageUrls" TEXT[],
ADD COLUMN     "missionId" TEXT,
ADD COLUMN     "questionImageCaptions" TEXT[],
ADD COLUMN     "questionImageUrls" TEXT[],
ADD COLUMN     "subject" TEXT NOT NULL DEFAULT '全活動';

-- AlterTable
ALTER TABLE "Room" DROP COLUMN "building",
DROP COLUMN "floor",
ADD COLUMN     "checkIn" TIMESTAMP(3),
ADD COLUMN     "checkOut" TIMESTAMP(3),
ADD COLUMN     "hotelId" TEXT,
ADD COLUMN     "missionId" TEXT,
ALTER COLUMN "roomNumber" DROP NOT NULL,
ALTER COLUMN "type" SET DEFAULT 'One double bed';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "englishNickname" TEXT,
ADD COLUMN     "gender" TEXT,
ADD COLUMN     "lineId" TEXT,
ADD COLUMN     "passportName" TEXT,
ALTER COLUMN "status" SET DEFAULT 'UNCONFIRMED';

-- CreateTable
CREATE TABLE "VisaProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "occupation" TEXT,
    "homeAddress" TEXT,
    "fatherName" TEXT,
    "motherName" TEXT,
    "maritalStatus" TEXT,
    "spouseName" TEXT,
    "isPakistaniCitizen" BOOLEAN NOT NULL DEFAULT false,
    "invitingOrganization" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VisaProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Hotel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "checkIn" TIMESTAMP(3),
    "checkOut" TIMESTAMP(3),
    "missionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Hotel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicalMission" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "countries" "MissionCountry"[],
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "imageUrls" TEXT[],
    "organizer" TEXT NOT NULL,
    "coOrganizer" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MedicalMission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MissionRegistration" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "missionId" TEXT NOT NULL,
    "status" "VolunteerStatus" NOT NULL DEFAULT 'UNCONFIRMED',
    "profession" TEXT,
    "hasExperience" BOOLEAN NOT NULL DEFAULT false,
    "serviceTypes" TEXT[],
    "dietary" TEXT,
    "otherAllergies" TEXT,
    "accommodation" TEXT,
    "departureLocation" TEXT,
    "preferredDeparture" TIMESTAMP(3),
    "preferredReturn" TIMESTAMP(3),
    "notes" TEXT,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MissionRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VisaProfile_userId_key" ON "VisaProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MissionRegistration_userId_missionId_key" ON "MissionRegistration"("userId", "missionId");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_token_key" ON "PasswordResetToken"("token");

-- AddForeignKey
ALTER TABLE "VisaProfile" ADD CONSTRAINT "VisaProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "MedicalMission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Group" ADD CONSTRAINT "Group_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "MedicalMission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "MedicalMission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "MedicalMission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QA" ADD CONSTRAINT "QA_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "MedicalMission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hotel" ADD CONSTRAINT "Hotel_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "MedicalMission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionRegistration" ADD CONSTRAINT "MissionRegistration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionRegistration" ADD CONSTRAINT "MissionRegistration_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "MedicalMission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

