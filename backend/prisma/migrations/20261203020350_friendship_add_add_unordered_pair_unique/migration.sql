CREATE UNIQUE INDEX "friendship_unordered_pair_unique"
ON "Friendship" (LEAST("senderId", "receiverId"), GREATEST("senderId", "receiverId"));