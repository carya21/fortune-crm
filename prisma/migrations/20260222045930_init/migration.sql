-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerName" TEXT NOT NULL,
    "phoneNumberE164" TEXT NOT NULL,
    "phoneHash" TEXT,
    "birthDate" TEXT NOT NULL,
    "gender" TEXT,
    "birthTime" TEXT,
    "joinDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "marketingAgree" BOOLEAN NOT NULL DEFAULT false,
    "marketingAgreeAt" DATETIME,
    "marketingOptOutAt" DATETIME,
    "consentVersion" TEXT NOT NULL DEFAULT '1.0',
    "sourceChannel" TEXT,
    "campaignId" TEXT,
    "storeId" TEXT,
    "lastFortuneAt" DATETIME,
    "lastMessageAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'active'
);

-- CreateTable
CREATE TABLE "ConsentLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "consentType" TEXT NOT NULL,
    "consentValue" BOOLEAN NOT NULL,
    "consentText" TEXT NOT NULL,
    "consentVersion" TEXT NOT NULL,
    "capturedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "referrer" TEXT,
    CONSTRAINT "ConsentLog_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MessageJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "messageType" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'sms',
    "templateId" TEXT,
    "scheduledAt" DATETIME NOT NULL,
    "sentAt" DATETIME,
    "deliveryStatus" TEXT NOT NULL DEFAULT 'pending',
    "providerMessageId" TEXT,
    "failReason" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    CONSTRAINT "MessageJob_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Fortune" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "zodiacSign" TEXT NOT NULL,
    "todayEnergy" TEXT NOT NULL,
    "actionAdvice" TEXT NOT NULL,
    "luckyMenu" TEXT NOT NULL,
    "luckyMenuId" TEXT,
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Fortune_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Fortune_luckyMenuId_fkey" FOREIGN KEY ("luckyMenuId") REFERENCES "Menu" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Menu" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "tags" TEXT NOT NULL,
    "element" TEXT NOT NULL,
    "price" INTEGER,
    "available" BOOLEAN NOT NULL DEFAULT true
);

-- CreateIndex
CREATE UNIQUE INDEX "Customer_phoneNumberE164_key" ON "Customer"("phoneNumberE164");

-- CreateIndex
CREATE UNIQUE INDEX "MessageJob_idempotencyKey_key" ON "MessageJob"("idempotencyKey");
