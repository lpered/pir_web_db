CREATE TABLE "PaddleCustomer" (
    "customerId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "lastEventAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PaddleCustomer_pkey" PRIMARY KEY ("customerId")
);

CREATE INDEX "PaddleCustomer_email_idx" ON "PaddleCustomer"("email");

CREATE TABLE "PaddleSubscription" (
    "subscriptionId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "priceId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "scheduledChangeAction" TEXT,
    "scheduledChangeAt" TIMESTAMP(3),
    "lastEventAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PaddleSubscription_pkey" PRIMARY KEY ("subscriptionId")
);

CREATE INDEX "PaddleSubscription_customerId_status_idx" ON "PaddleSubscription"("customerId", "status");

CREATE TABLE "ProcessedPaddleEvent" (
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProcessedPaddleEvent_pkey" PRIMARY KEY ("eventId")
);

ALTER TABLE "User" ADD COLUMN "paddleCustomerId" TEXT;

CREATE UNIQUE INDEX "User_paddleCustomerId_key" ON "User"("paddleCustomerId");

ALTER TABLE "PaddleSubscription"
ADD CONSTRAINT "PaddleSubscription_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "PaddleCustomer"("customerId")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "User"
ADD CONSTRAINT "User_paddleCustomerId_fkey"
FOREIGN KEY ("paddleCustomerId") REFERENCES "PaddleCustomer"("customerId")
ON DELETE RESTRICT ON UPDATE CASCADE;
