/**
 * Seed Firestore with realistic launch data (V1).
 *
 * Usage (PowerShell):
 *  $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccount.json"
 *  node .\scripts\seed.js --project your-firebase-project-id
 *
 * Notes:
 * - Creates users/{uid} docs (random uids), posts, and postLikes.
 * - Points are awarded by Cloud Functions when you write likes/posts in production.
 *   If you run against emulator, ensure functions are running if you want points.
 */
const admin = require('firebase-admin');

function arg(name, fallback) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx === -1) return fallback;
  return process.argv[idx + 1] ?? fallback;
}

const projectId = arg('project', process.env.GCLOUD_PROJECT);
if (!projectId) {
  console.error('Missing --project <id> (or set GCLOUD_PROJECT)');
  process.exit(1);
}

admin.initializeApp({ projectId });
const db = admin.firestore();

const campusUsernames = [
  'librarylegend',
  'dormroomoracle',
  'lateNightLab',
  'campuscomedian',
  'quadwanderer',
  'cafeteriaCritic',
  'groupChatMVP',
  'lectureHallGhost',
  'midtermSurvivor',
  'gymat6am',
  'parkingLotPhilosopher',
  'sweatpantsCEO',
  'syllabusSkimmer',
  'fomoFactory',
  'coffeeLineKing',
  'studySpotScout',
  'clubFairPro',
  'rinksideRival',
  'stairwellDJ',
  'finalsWeekFuel',
];

const posts = [
  'If you sit in the front row you either have it together or you’re terrified.',
  'The dining hall chicken is playing defense today.',
  'Someone just sprinted across the quad like they’re in a movie. Respect.',
  'Library whispering is louder than normal talking. How.',
  'Group project: 1 leader, 3 spectators.',
  'The campus email subject lines are always so dramatic.',
  'I swear the printer can smell fear.',
  'If you see me in the gym no you didn’t.',
  'Who decided 8am is a real time.',
  'The coffee line is a social experiment.',
  'I’m one more “quick announcement” away from transferring.',
  'This campus has two seasons: wind and windier.',
  'My sleep schedule is a rumor.',
  'Somebody’s playlist in the dorm hallway is carrying the whole building.',
  'We all pretend we don’t care about the leaderboard.',
  'The vibes in the lecture hall are tense today.',
  'I need whoever is top 3 to blink twice if it’s worth it.',
  'If you’re reading this, go post something. Don’t be boring.',
  'Campus gossip is faster than Wi‑Fi.',
  'I just witnessed the fastest parallel parking in college history.',
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function nowMinusHours(h) {
  return Date.now() - h * 60 * 60 * 1000;
}

async function main() {
  const userCount = Number(arg('users', '15'));
  const postCount = Number(arg('posts', '40'));
  const likeCount = Number(arg('likes', '120'));

  const userIds = [];
  const batch1 = db.batch();
  for (let i = 0; i < userCount; i++) {
    const uid = db.collection('_').doc().id;
    userIds.push(uid);
    const username = campusUsernames[i % campusUsernames.length] + (i < 10 ? '' : i);
    batch1.set(db.collection('users').doc(uid), {
      uid,
      email: `${username}@example.edu`,
      username,
      bio: 'Just trying to climb.',
      totalPoints: 0,
      dailyPoints: 0,
      currentRank: 0,
      previousRank: 0,
      createdAt: nowMinusHours(24 * 7 + i),
    });
  }
  await batch1.commit();

  const postIds = [];
  for (let i = 0; i < postCount; i++) {
    const authorId = pick(userIds);
    const authorSnap = await db.collection('users').doc(authorId).get();
    const authorUsername = authorSnap.data().username;
    const ref = await db.collection('posts').add({
      authorId,
      authorUsername,
      content: pick(posts),
      likeCount: 0,
      createdAt: nowMinusHours(Math.floor(Math.random() * 20)),
      hidden: false,
      reportCount: 0,
    });
    postIds.push({ id: ref.id, authorId });
  }

  // Likes (unique per post+user)
  const seen = new Set();
  const batch2 = db.batch();
  let written = 0;
  while (written < likeCount) {
    const p = pick(postIds);
    const likerId = pick(userIds);
    if (likerId === p.authorId) continue;
    const key = `${p.id}_${likerId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    batch2.set(db.collection('postLikes').doc(key), {
      postId: p.id,
      postAuthorId: p.authorId,
      userId: likerId,
      createdAt: nowMinusHours(Math.floor(Math.random() * 18)),
    });
    written++;
  }
  await batch2.commit();

  console.log(
    `Seeded: ${userIds.length} users, ${postIds.length} posts, ${written} postLikes into project ${projectId}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

