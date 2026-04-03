"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.dailyActivityBonusJob = exports.weeklyResetJob = exports.strikeDecayJob = exports.finalHourReminderJob = exports.trustRecalculationJob = exports.dailyReminderJob = exports.dailyResetJob = exports.onReportCreated = exports.onLikeDeleted = exports.onLikeCreated = exports.onPostCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = __importStar(require("firebase-admin"));
admin.initializeApp();
const db = admin.firestore();
const POINTS = {
    LIKE_RECEIVED: 2,
    POST_CREATED: 5,
    DAILY_ACTIVITY: 10,
    DAILY_CAP: 200,
};
function getDateKey(date = new Date()) {
    return date.toISOString().slice(0, 10);
}
const ANTI_ABUSE = {
    MIN_ACCOUNT_AGE_MS: 3 * 24 * 60 * 60 * 1000,
    MIN_TOTAL_POINTS_FOR_IMPACT: 20,
    MIN_MS_BETWEEN_PAIR_LIKES: 30 * 1000,
    BURST_WINDOW_MS: 60 * 1000,
    BURST_MAX_INTERACTIONS: 4,
    FULL_VALUE_LIKES_PER_PAIR_PER_DAY: 3,
    HALF_VALUE_LIKES_PER_PAIR_PER_DAY: 6,
    MAX_POINTS_FROM_SINGLE_LIKER_PER_DAY: 8,
    MUTUAL_WINDOW_MS: 8 * 60 * 1000,
    MUTUAL_MAX_BACK_AND_FORTH: 3,
};
const MODERATION = {
    AUTO_HIDE_REPORTS_THRESHOLD: 3,
    BANNED_WORDS: ['kys', 'nigger', 'fag', 'retard'],
};
const BATCH_SIZE = 350;
const WRITE_BATCH_LIMIT = 450;
const JOB_GUARDRAILS = {
    MAX_USERS_PER_RUN: 50000,
    MAX_NOTIFICATIONS_PER_RUN: 30000,
    MAX_BATCH_COMMITS_PER_RUN: 220,
    MAX_MS_PER_JOB: 8 * 60 * 1000,
    LOW_IMPACT_SAMPLE_RATE: 0.35,
};
function clampDelta(currentDaily, base) {
    if (currentDaily >= POINTS.DAILY_CAP)
        return 0;
    return Math.min(base, POINTS.DAILY_CAP - currentDaily);
}
function buildTrustScore(input) {
    const accountAgeDays = Math.max(0, (Date.now() - (input.createdAt || 0)) / (1000 * 60 * 60 * 24));
    const ageScore = Math.min(1, accountAgeDays / 30);
    const postScore = Math.min(1, input.totalPosts / 40);
    const activityScore = Math.min(1, input.daysActive / 14);
    const uniqueScore = Math.min(1, input.uniqueOutInteractions / 25);
    return Number((0.35 * ageScore + 0.25 * postScore + 0.2 * activityScore + 0.2 * uniqueScore).toFixed(3));
}
function hoursUntilUtcMidnight() {
    const now = new Date();
    const next = new Date(now);
    next.setUTCHours(24, 0, 0, 0);
    return Math.max(0, Math.floor((next.getTime() - now.getTime()) / (1000 * 60 * 60)));
}
function startJob(job) {
    const metrics = {
        job,
        startedAt: Date.now(),
        processed: 0,
        writes: 0,
        errors: 0,
        batches: 0,
    };
    console.log(JSON.stringify({ job, stage: 'start', ts: metrics.startedAt }));
    return metrics;
}
function endJob(metrics) {
    const elapsedMs = Date.now() - metrics.startedAt;
    console.log(JSON.stringify({
        job: metrics.job,
        stage: 'end',
        elapsedMs,
        processed: metrics.processed,
        writes: metrics.writes,
        errors: metrics.errors,
        batches: metrics.batches,
    }));
}
function shouldStopForGuardrails(metrics) {
    const elapsed = Date.now() - metrics.startedAt;
    return (elapsed >= JOB_GUARDRAILS.MAX_MS_PER_JOB ||
        metrics.batches >= JOB_GUARDRAILS.MAX_BATCH_COMMITS_PER_RUN ||
        metrics.processed >= JOB_GUARDRAILS.MAX_USERS_PER_RUN);
}
function stableFraction(key) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) {
        h ^= key.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
}
function notificationDocId(type, userId, key, suffix = '') {
    return `${type}_${userId}_${key}${suffix ? `_${suffix}` : ''}`;
}
async function hasJobRun(jobName, key) {
    const lockRef = db.collection('jobLocks').doc(`${jobName}_${key}`);
    const lockSnap = await lockRef.get();
    if (lockSnap.exists)
        return true;
    await lockRef.set({ jobName, key, createdAt: Date.now() }, { merge: false });
    return false;
}
async function commitQueuedWrites(mutations, metrics) {
    let cursor = 0;
    while (cursor < mutations.length) {
        const batch = db.batch();
        const chunk = mutations.slice(cursor, cursor + WRITE_BATCH_LIMIT);
        chunk.forEach((fn) => fn(batch));
        await batch.commit();
        metrics.batches += 1;
        metrics.writes += chunk.length;
        cursor += WRITE_BATCH_LIMIT;
        if (shouldStopForGuardrails(metrics)) {
            console.log(JSON.stringify({
                job: metrics.job,
                stage: 'guardrail_stop',
                processed: metrics.processed,
                writes: metrics.writes,
                batches: metrics.batches,
            }));
            break;
        }
    }
}
async function pagedUsersByOrder(field, direction = 'desc') {
    let lastDoc = null;
    const docs = [];
    while (true) {
        let q = db.collection('users').orderBy(field, direction).orderBy('__name__').limit(BATCH_SIZE);
        if (lastDoc)
            q = q.startAfter(lastDoc);
        const snap = await q.get();
        if (snap.empty)
            break;
        docs.push(...snap.docs);
        lastDoc = snap.docs[snap.docs.length - 1];
    }
    return docs;
}
exports.onPostCreated = (0, firestore_1.onDocumentCreated)('posts/{postId}', async (event) => {
    const post = event.data?.data();
    if (!post)
        return;
    const uid = post.authorId;
    const statId = `${uid}_${getDateKey()}`;
    const statRef = db.collection('dailyStats').doc(statId);
    const userRef = db.collection('users').doc(uid);
    const postId = event.params.postId;
    const postRef = db.collection('posts').doc(postId);
    const activityRef = db.collection('userActivity').doc(`${uid}_${getDateKey()}`);
    await db.runTransaction(async (tx) => {
        const [statSnap, userSnap, activitySnap] = await Promise.all([
            tx.get(statRef),
            tx.get(userRef),
            tx.get(activityRef),
        ]);
        const userData = userSnap.data() ?? {};
        const currentDaily = userSnap.data()?.dailyPoints ?? 0;
        const totalPosts = userData.totalPosts ?? 0;
        const daysActive = userData.daysActive ?? 0;
        const uniqueOutInteractions = userData.uniqueOutInteractions ?? 0;
        const nextDaysActive = userData.daysActive ?? 0;
        const incrementDays = activitySnap.exists ? 0 : 1;
        const trustScore = buildTrustScore({
            createdAt: userData.createdAt ?? 0,
            totalPosts: totalPosts + 1,
            daysActive: nextDaysActive + incrementDays,
            uniqueOutInteractions,
        });
        const delta = clampDelta(currentDaily, Math.round(POINTS.POST_CREATED * Math.max(0.2, trustScore)));
        if (delta <= 0)
            return;
        tx.set(statRef, {
            uid,
            date: getDateKey(),
            postPoints: admin.firestore.FieldValue.increment(delta),
            updatedAt: Date.now(),
        }, { merge: true });
        tx.set(userRef, {
            trustScore,
            totalPosts: admin.firestore.FieldValue.increment(1),
            daysActive: admin.firestore.FieldValue.increment(incrementDays),
            dailyPoints: admin.firestore.FieldValue.increment(delta),
            weeklyPoints: admin.firestore.FieldValue.increment(delta),
            totalPoints: admin.firestore.FieldValue.increment(delta),
            lastActiveDate: getDateKey(),
        }, { merge: true });
        if (!activitySnap.exists) {
            tx.set(activityRef, { uid, date: getDateKey(), createdAt: Date.now() }, { merge: true });
        }
    });
    const content = post.content ?? '';
    const lowered = content.toLowerCase();
    const hit = MODERATION.BANNED_WORDS.find((w) => lowered.includes(w));
    if (hit) {
        await postRef.set({
            hidden: true,
            moderation: { reason: 'banned_word', word: hit, flaggedAt: Date.now() },
        }, { merge: true });
    }
});
exports.onLikeCreated = (0, firestore_1.onDocumentCreated)('postLikes/{likeId}', async (event) => {
    const like = event.data?.data();
    if (!like)
        return;
    const postId = like.postId;
    const postAuthorId = like.postAuthorId;
    const likerId = like.userId;
    if (postAuthorId === likerId)
        return;
    const dateKey = getDateKey();
    const statId = `${postAuthorId}_${dateKey}`;
    const statRef = db.collection('dailyStats').doc(statId);
    const userRef = db.collection('users').doc(postAuthorId);
    const likerRef = db.collection('users').doc(likerId);
    const pairRef = db.collection('pairDaily').doc(`${likerId}_${postAuthorId}_${dateKey}`);
    const reversePairRef = db.collection('pairDaily').doc(`${postAuthorId}_${likerId}_${dateKey}`);
    const likerDailyRef = db.collection('likerDaily').doc(`${likerId}_${postAuthorId}_${dateKey}`);
    const likerActivityRef = db.collection('userActivity').doc(`${likerId}_${dateKey}`);
    const postRef = db.collection('posts').doc(postId);
    await db.runTransaction(async (tx) => {
        const [authorSnap, likerSnap, pairSnap, reversePairSnap, likerDailySnap, likerActivitySnap] = await Promise.all([
            tx.get(userRef),
            tx.get(likerRef),
            tx.get(pairRef),
            tx.get(reversePairRef),
            tx.get(likerDailyRef),
            tx.get(likerActivityRef),
        ]);
        tx.set(postRef, { likeCount: admin.firestore.FieldValue.increment(1) }, { merge: true });
        const liker = likerSnap.data() ?? {};
        const likerCreatedAt = liker.createdAt ?? 0;
        const likerTotalPoints = liker.totalPoints ?? 0;
        const likerTotalPosts = liker.totalPosts ?? 0;
        const likerDaysActive = liker.daysActive ?? 0;
        const likerUniqueOut = liker.uniqueOutInteractions ?? 0;
        const trustScore = buildTrustScore({
            createdAt: likerCreatedAt,
            totalPosts: likerTotalPosts,
            daysActive: likerDaysActive,
            uniqueOutInteractions: likerUniqueOut,
        });
        const isEligibleLiker = Date.now() - likerCreatedAt >= ANTI_ABUSE.MIN_ACCOUNT_AGE_MS &&
            likerTotalPoints >= ANTI_ABUSE.MIN_TOTAL_POINTS_FOR_IMPACT &&
            trustScore >= 0.2;
        const pair = pairSnap.data();
        const now = Date.now();
        const lastLikeAt = pair?.lastLikeAt ?? 0;
        if (now - lastLikeAt < ANTI_ABUSE.MIN_MS_BETWEEN_PAIR_LIKES) {
            tx.set(pairRef, { lastLikeAt: now }, { merge: true });
            return;
        }
        const burstCount = pair?.burstCount ?? 0;
        const burstWindowStart = pair?.burstWindowStart ?? 0;
        const inBurstWindow = now - burstWindowStart <= ANTI_ABUSE.BURST_WINDOW_MS;
        const nextBurstCount = inBurstWindow ? burstCount + 1 : 1;
        if (nextBurstCount > ANTI_ABUSE.BURST_MAX_INTERACTIONS)
            return;
        const count = pair?.likeCount ?? 0;
        const reverseCount = reversePairSnap.data()?.likeCount ?? 0;
        const reverseLastLikeAt = reversePairSnap.data()?.lastLikeAt ?? 0;
        const rapidMutual = now - reverseLastLikeAt <= ANTI_ABUSE.MUTUAL_WINDOW_MS &&
            count + reverseCount >= ANTI_ABUSE.MUTUAL_MAX_BACK_AND_FORTH;
        const suspiciousSpike = nextBurstCount >= ANTI_ABUSE.BURST_MAX_INTERACTIONS - 1 && count >= 3;
        tx.set(pairRef, {
            likerId,
            authorId: postAuthorId,
            date: dateKey,
            likeCount: count + 1,
            lastLikeAt: now,
            burstCount: nextBurstCount,
            burstWindowStart: inBurstWindow ? burstWindowStart : now,
        }, { merge: true });
        const isFirstUniquePairToday = count === 0;
        if (isFirstUniquePairToday || !likerActivitySnap.exists) {
            const likerDaysActive = liker.daysActive ?? 0;
            const nextUniqueOut = liker.uniqueOutInteractions + (isFirstUniquePairToday ? 1 : 0);
            const nextDaysActive = likerDaysActive + (likerActivitySnap.exists ? 0 : 1);
            const likerTrust = buildTrustScore({
                createdAt: likerCreatedAt,
                totalPosts: likerTotalPosts,
                daysActive: nextDaysActive,
                uniqueOutInteractions: nextUniqueOut,
            });
            tx.set(likerRef, {
                uniqueOutInteractions: admin.firestore.FieldValue.increment(isFirstUniquePairToday ? 1 : 0),
                daysActive: admin.firestore.FieldValue.increment(likerActivitySnap.exists ? 0 : 1),
                trustScore: likerTrust,
            }, { merge: true });
            if (!likerActivitySnap.exists) {
                tx.set(likerActivityRef, { uid: likerId, date: dateKey, createdAt: now }, { merge: true });
            }
        }
        if (!isEligibleLiker) {
            tx.create(db.collection('notifications').doc(), {
                userId: postAuthorId,
                type: 'like',
                payload: { fromUserId: likerId, points: 0 },
                read: false,
                createdAt: Date.now(),
            });
            return;
        }
        let base = POINTS.LIKE_RECEIVED;
        if (count + 1 > ANTI_ABUSE.HALF_VALUE_LIKES_PER_PAIR_PER_DAY)
            base = 0;
        else if (count + 1 > ANTI_ABUSE.FULL_VALUE_LIKES_PER_PAIR_PER_DAY)
            base = Math.floor(base / 2);
        if (rapidMutual || suspiciousSpike)
            base = 0;
        const likerDailyPoints = likerDailySnap.data()?.awardedPoints ?? 0;
        if (likerDailyPoints >= ANTI_ABUSE.MAX_POINTS_FROM_SINGLE_LIKER_PER_DAY)
            base = 0;
        const currentDaily = authorSnap.data()?.dailyPoints ?? 0;
        const trustAdjusted = Math.floor(base * Math.max(0.1, trustScore));
        const delta = clampDelta(currentDaily, trustAdjusted);
        if (delta <= 0)
            return;
        tx.set(statRef, { likePoints: admin.firestore.FieldValue.increment(delta) }, { merge: true });
        tx.set(likerDailyRef, {
            likerId,
            receiverId: postAuthorId,
            date: dateKey,
            awardedPoints: admin.firestore.FieldValue.increment(delta),
        }, { merge: true });
        tx.set(userRef, {
            dailyPoints: admin.firestore.FieldValue.increment(delta),
            weeklyPoints: admin.firestore.FieldValue.increment(delta),
            totalPoints: admin.firestore.FieldValue.increment(delta),
            lastActiveDate: dateKey,
        }, { merge: true });
        tx.create(db.collection('notifications').doc(), {
            userId: postAuthorId,
            type: 'like',
            payload: { fromUserId: likerId, postId, points: delta },
            read: false,
            createdAt: Date.now(),
        });
    });
});
exports.onLikeDeleted = (0, firestore_1.onDocumentDeleted)('postLikes/{likeId}', async (event) => {
    const like = event.data?.data();
    if (!like)
        return;
    const postId = like.postId;
    if (!postId)
        return;
    await db.collection('posts').doc(postId).set({ likeCount: admin.firestore.FieldValue.increment(-1) }, { merge: true });
});
exports.onReportCreated = (0, firestore_1.onDocumentCreated)('postReports/{reportId}', async (event) => {
    const report = event.data?.data();
    if (!report)
        return;
    const postId = report.postId;
    const postAuthorId = report.postAuthorId;
    const reporterId = report.reporterId;
    if (!postId || !postAuthorId || !reporterId)
        return;
    const postRef = db.collection('posts').doc(postId);
    const authorRef = db.collection('users').doc(postAuthorId);
    await db.runTransaction(async (tx) => {
        const [postSnap, authorSnap] = await Promise.all([tx.get(postRef), tx.get(authorRef)]);
        if (!postSnap.exists)
            return;
        const nextCount = (postSnap.data()?.reportCount ?? 0) + 1;
        const strikesToAdd = nextCount >= MODERATION.AUTO_HIDE_REPORTS_THRESHOLD ? 1 : 0;
        const currentStrikes = authorSnap.data()?.strikes ?? 0;
        const totalStrikes = currentStrikes + strikesToAdd;
        const cooldownHours = Math.min(48, Math.pow(2, Math.max(0, totalStrikes - 1)) * 3);
        const cooldownUntil = totalStrikes >= 2 ? Date.now() + cooldownHours * 60 * 60 * 1000 : authorSnap.data()?.cooldownUntil ?? null;
        const bannedUntil = totalStrikes >= 4 ? Date.now() + 24 * 60 * 60 * 1000 : authorSnap.data()?.bannedUntil ?? null;
        tx.set(postRef, {
            reportCount: admin.firestore.FieldValue.increment(1),
            hidden: nextCount >= MODERATION.AUTO_HIDE_REPORTS_THRESHOLD ? true : postSnap.data()?.hidden ?? false,
        }, { merge: true });
        if (strikesToAdd > 0) {
            tx.set(authorRef, {
                strikes: admin.firestore.FieldValue.increment(1),
                cooldownUntil,
                bannedUntil,
            }, { merge: true });
        }
        tx.create(db.collection('moderationEvents').doc(), {
            type: 'post_reported',
            postId,
            postAuthorId,
            reporterId,
            createdAt: Date.now(),
        });
    });
});
exports.dailyResetJob = (0, scheduler_1.onSchedule)('every day 00:00', async () => {
    const metrics = startJob('dailyResetJob');
    const dateKey = getDateKey();
    if (await hasJobRun('dailyResetJob', dateKey)) {
        console.log(JSON.stringify({ job: 'dailyResetJob', stage: 'skip', reason: 'already_ran', dateKey }));
        return;
    }
    const nowTs = Date.now();
    const dailyDocs = await pagedUsersByOrder('dailyPoints', 'desc');
    const weeklyDocs = await pagedUsersByOrder('weeklyPoints', 'desc');
    const totalDocs = await pagedUsersByOrder('totalPoints', 'desc');
    const weeklyRanks = new Map();
    weeklyDocs.forEach((d, i) => weeklyRanks.set(d.id, i + 1));
    const totalRanks = new Map();
    totalDocs.forEach((d, i) => totalRanks.set(d.id, i + 1));
    const ordered = dailyDocs.map((d) => ({ uid: d.id, data: d.data() }));
    const ranksByUid = new Map();
    ordered.forEach((entry, idx) => ranksByUid.set(entry.uid, idx + 1));
    const rivalsByUid = new Map();
    ordered.forEach((entry, idx) => {
        if (shouldStopForGuardrails(metrics))
            return;
        const neighborUids = ordered
            .filter((_, i) => Math.abs(i - idx) <= 2 && i !== idx)
            .map((r) => r.uid);
        rivalsByUid.set(entry.uid, neighborUids);
    });
    const mutations = [];
    ordered.forEach((entry, idx) => {
        const uid = entry.uid;
        const userData = entry.data;
        const nextRank = idx + 1;
        const prevRank = userData.currentRank ?? 0;
        const entryRef = db.collection('leaderboardSnapshots').doc(dateKey).collection('entries').doc(uid);
        mutations.push((b) => b.set(entryRef, { uid, rank: nextRank, points: userData.dailyPoints ?? 0, previousRank: prevRank, createdAt: nowTs }));
        mutations.push((b) => b.set(db.collection('users').doc(uid), {
            previousRank: prevRank,
            currentRank: nextRank,
            dailyPoints: 0,
            rivalUids: rivalsByUid.get(uid) ?? [],
            weeklyRank: weeklyRanks.get(uid) ?? 0,
            totalRank: totalRanks.get(uid) ?? 0,
        }, { merge: true }));
        if (prevRank !== nextRank) {
            const id = notificationDocId('rank_change', uid, dateKey, `${prevRank}_${nextRank}`);
            mutations.push((b) => b.set(db.collection('notifications').doc(id), {
                userId: uid,
                type: prevRank < nextRank ? 'rank_dropped' : 'rank_change',
                payload: { previousRank: prevRank, currentRank: nextRank },
                read: false,
                createdAt: nowTs,
            }));
        }
        if (prevRank > 0 && nextRank > prevRank) {
            const surpassedBy = ordered[nextRank - 2]?.uid ?? '';
            const isRival = surpassedBy ? (rivalsByUid.get(uid) ?? []).includes(surpassedBy) : false;
            const id = notificationDocId('surpassed', uid, dateKey, `${nextRank}`);
            mutations.push((b) => b.set(db.collection('notifications').doc(id), {
                userId: uid,
                type: 'surpassed',
                payload: { previousRank: prevRank, currentRank: nextRank, surpassedByUid: surpassedBy, isRival },
                read: false,
                createdAt: nowTs,
            }));
        }
        if (nextRank > 3 && nextRank <= 6) {
            const top3Points = ordered[2]?.data.dailyPoints ?? 0;
            const currentPoints = userData.dailyPoints ?? 0;
            const id = notificationDocId('close_to_top3', uid, dateKey, `${nextRank}`);
            mutations.push((b) => b.set(db.collection('notifications').doc(id), {
                userId: uid,
                type: 'close_to_top3',
                payload: { currentRank: nextRank, pointsAway: Math.max(0, top3Points - currentPoints) },
                read: false,
                createdAt: nowTs,
            }));
        }
    });
    metrics.processed = ordered.length;
    await commitQueuedWrites(mutations, metrics);
    endJob(metrics);
});
exports.dailyReminderJob = (0, scheduler_1.onSchedule)('every day 09:00', async () => {
    const metrics = startJob('dailyReminderJob');
    const dateKey = getDateKey();
    if (await hasJobRun('dailyReminderJob', dateKey)) {
        console.log(JSON.stringify({ job: 'dailyReminderJob', stage: 'skip', reason: 'already_ran', dateKey }));
        return;
    }
    const users = await pagedUsersByOrder('currentRank', 'asc');
    const nowTs = Date.now();
    let notifCount = 0;
    const mutations = users
        .filter((u) => {
        notifCount += 1;
        return notifCount <= JOB_GUARDRAILS.MAX_NOTIFICATIONS_PER_RUN;
    })
        .map((u) => (b) => b.set(db.collection('notifications').doc(notificationDocId('daily_reminder', u.id, dateKey, '0900')), {
        userId: u.id,
        type: 'daily_reminder',
        payload: { message: 'Climb today leaderboard and earn your BIDS.' },
        read: false,
        createdAt: nowTs,
    }));
    metrics.processed = users.length;
    await commitQueuedWrites(mutations, metrics);
    endJob(metrics);
});
exports.trustRecalculationJob = (0, scheduler_1.onSchedule)('every day 01:15', async () => {
    const metrics = startJob('trustRecalculationJob');
    const dateKey = getDateKey();
    if (await hasJobRun('trustRecalculationJob', dateKey)) {
        console.log(JSON.stringify({ job: 'trustRecalculationJob', stage: 'skip', reason: 'already_ran', dateKey }));
        return;
    }
    const nowTs = Date.now();
    const cutoffDate = getDateKey(new Date(nowTs - 30 * 24 * 60 * 60 * 1000));
    // Process drift correction only for recently active users + top-ranked users.
    const activeSnap = await db.collection('users').where('lastActiveDate', '>=', cutoffDate).limit(2000).get();
    const topSnap = await db.collection('users').orderBy('currentRank', 'asc').limit(300).get();
    const userMap = new Map();
    activeSnap.docs.forEach((d) => userMap.set(d.id, d));
    topSnap.docs.forEach((d) => userMap.set(d.id, d));
    const mutations = [];
    for (const userDoc of userMap.values()) {
        if (shouldStopForGuardrails(metrics))
            break;
        try {
            const uid = userDoc.id;
            const userData = userDoc.data();
            const rank = userData.currentRank ?? 999999;
            const isHighImpact = rank <= 500 || rank === 0;
            if (!isHighImpact) {
                const sampled = stableFraction(`${uid}_${dateKey}`) < JOB_GUARDRAILS.LOW_IMPACT_SAMPLE_RATE;
                if (!sampled)
                    continue;
            }
            const activityRecent = await db
                .collection('userActivity')
                .where('uid', '==', uid)
                .where('date', '>=', cutoffDate)
                .get();
            const pairRecent = await db
                .collection('pairDaily')
                .where('likerId', '==', uid)
                .where('date', '>=', cutoffDate)
                .get();
            const uniqueOutRecent = new Set(pairRecent.docs.map((d) => d.data().authorId)).size;
            const trustScore = buildTrustScore({
                createdAt: userData.createdAt ?? 0,
                totalPosts: userData.totalPosts ?? 0,
                daysActive: activityRecent.size,
                uniqueOutInteractions: uniqueOutRecent,
            });
            const lastActiveDate = userData.lastActiveDate ?? '';
            const inactiveDays = lastActiveDate
                ? Math.max(0, Math.floor((nowTs - new Date(lastActiveDate).getTime()) / (1000 * 60 * 60 * 24)))
                : 999;
            const decay = inactiveDays >= 3 ? Math.min(0.2, inactiveDays * 0.01) : 0;
            const consistencyBoost = activityRecent.size >= 5 ? 0.03 : 0;
            const nextTrust = Math.max(0.05, Math.min(1, trustScore - decay + consistencyBoost));
            mutations.push((b) => b.set(db.collection('users').doc(uid), { trustScore: Number(nextTrust.toFixed(3)), trustScoreUpdatedAt: nowTs }, { merge: true }));
            metrics.processed += 1;
        }
        catch {
            metrics.errors += 1;
        }
    }
    await commitQueuedWrites(mutations, metrics);
    const riskMutations = [];
    topSnap.docs.forEach((user) => {
        const data = user.data();
        const isInactiveRisk = (data.lastActiveDate ?? '') !== dateKey;
        if (data.currentRank <= 20 && isInactiveRisk) {
            const id = notificationDocId('risk_reminder', user.id, dateKey, '0100');
            riskMutations.push((b) => b.set(db.collection('notifications').doc(id), {
                userId: user.id,
                type: 'daily_reminder',
                payload: { message: 'You may lose your rank soon. Post now to defend your spot.' },
                read: false,
                createdAt: nowTs,
            }));
        }
    });
    await commitQueuedWrites(riskMutations, metrics);
    endJob(metrics);
});
exports.finalHourReminderJob = (0, scheduler_1.onSchedule)('every day 22:55', async () => {
    const metrics = startJob('finalHourReminderJob');
    const dateKey = getDateKey();
    const users = await db.collection('users').orderBy('currentRank', 'asc').limit(200).get();
    const nowTs = Date.now();
    const mutations = [];
    users.docs.forEach((user) => {
        if (metrics.processed >= JOB_GUARDRAILS.MAX_NOTIFICATIONS_PER_RUN)
            return;
        const id = notificationDocId('final_hour', user.id, dateKey, '2300');
        mutations.push((b) => b.set(db.collection('notifications').doc(id), {
            userId: user.id,
            type: 'daily_reminder',
            payload: { message: 'Final hour to secure your position.', hoursToReset: hoursUntilUtcMidnight() },
            read: false,
            createdAt: nowTs,
        }));
    });
    metrics.processed = users.size;
    await commitQueuedWrites(mutations, metrics);
    endJob(metrics);
});
exports.strikeDecayJob = (0, scheduler_1.onSchedule)('every day 03:10', async () => {
    const metrics = startJob('strikeDecayJob');
    const dateKey = getDateKey();
    if (await hasJobRun('strikeDecayJob', dateKey)) {
        console.log(JSON.stringify({ job: 'strikeDecayJob', stage: 'skip', reason: 'already_ran', dateKey }));
        return;
    }
    const users = await db.collection('users').where('strikes', '>', 0).get();
    const mutations = users.docs.map((docSnap) => {
        const strikes = docSnap.data().strikes ?? 0;
        return (b) => b.set(db.collection('users').doc(docSnap.id), { strikes: Math.max(0, strikes - 1) }, { merge: true });
    });
    metrics.processed = users.size;
    await commitQueuedWrites(mutations, metrics);
    endJob(metrics);
});
exports.weeklyResetJob = (0, scheduler_1.onSchedule)('every monday 00:20', async () => {
    const metrics = startJob('weeklyResetJob');
    const weekKey = getDateKey();
    if (await hasJobRun('weeklyResetJob', weekKey)) {
        console.log(JSON.stringify({ job: 'weeklyResetJob', stage: 'skip', reason: 'already_ran', weekKey }));
        return;
    }
    const users = await pagedUsersByOrder('weeklyPoints', 'desc');
    const mutations = users.map((u) => (b) => b.set(db.collection('users').doc(u.id), { weeklyPoints: 0 }, { merge: true }));
    metrics.processed = users.length;
    await commitQueuedWrites(mutations, metrics);
    endJob(metrics);
});
exports.dailyActivityBonusJob = (0, scheduler_1.onSchedule)('every day 23:20', async () => {
    const metrics = startJob('dailyActivityBonusJob');
    const dateKey = getDateKey();
    if (await hasJobRun('dailyActivityBonusJob', dateKey)) {
        console.log(JSON.stringify({ job: 'dailyActivityBonusJob', stage: 'skip', reason: 'already_ran', dateKey }));
        return;
    }
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const postsSnapshot = await db
        .collection('posts')
        .where('createdAt', '>=', dayStart.getTime())
        .get();
    const activeUsers = new Set();
    postsSnapshot.docs.forEach((post) => {
        const uid = post.data().authorId;
        if (uid)
            activeUsers.add(uid);
    });
    for (const uid of activeUsers) {
        if (shouldStopForGuardrails(metrics))
            break;
        const statRef = db.collection('dailyStats').doc(`${uid}_${dateKey}`);
        const userRef = db.collection('users').doc(uid);
        await db.runTransaction(async (tx) => {
            const [statSnap, userSnap] = await Promise.all([tx.get(statRef), tx.get(userRef)]);
            const statData = statSnap.data();
            if (statData?.dailyBonusGranted)
                return;
            const currentDaily = userSnap.data()?.dailyPoints ?? 0;
            if (currentDaily >= POINTS.DAILY_CAP)
                return;
            const delta = Math.min(POINTS.DAILY_ACTIVITY, POINTS.DAILY_CAP - currentDaily);
            tx.set(statRef, {
                dailyBonusGranted: true,
                dailyBonusPoints: admin.firestore.FieldValue.increment(delta),
            }, { merge: true });
            tx.set(userRef, {
                dailyPoints: admin.firestore.FieldValue.increment(delta),
                weeklyPoints: admin.firestore.FieldValue.increment(delta),
                totalPoints: admin.firestore.FieldValue.increment(delta),
                lastActiveDate: dateKey,
            }, { merge: true });
        });
        metrics.processed += 1;
    }
    endJob(metrics);
});
