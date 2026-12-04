
export const MONTH_NAMES = [
  'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
  'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie',
]

export function fixEncoding(value) {
  if (typeof value !== 'string' || !/[\u00c2-\u00f4]/.test(value)) {
    return value || ''
  }

  try {
    const bytes = Uint8Array.from(value, (character) => {
      const code = character.charCodeAt(0)
      if (code > 255) throw new Error('Textul nu este Latin-1')
      return code
    })

    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return value
  }
}

export function normalizeName(value) {
  return fixEncoding(String(value || ''))
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('ro')
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractProfile(data) {
  const profile = { username: '', name: '' }

  const saveValue = (key, value) => {
    if (typeof value !== 'string' || !value.trim()) return

    const normalizedKey = key.toLowerCase().trim()
    const cleanValue = fixEncoding(value).trim()

    if (normalizedKey === 'username' && !profile.username) {
      profile.username = cleanValue
    }

    if (normalizedKey === 'name' && !profile.name) {
      profile.name = cleanValue
    }
  }

  const walk = (node, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 8) return

    if (!Array.isArray(node)) {
      if (node.string_map_data && typeof node.string_map_data === 'object') {
        for (const [key, entry] of Object.entries(node.string_map_data)) {
          saveValue(key, entry?.value)
        }
      }

      saveValue('username', node.username)
      saveValue('name', node.name)
    }

    const children = Array.isArray(node) ? node : Object.values(node)

    for (const child of children) {
      if (child && typeof child === 'object') walk(child, depth + 1)
    }
  }

  walk(data?.profile_user ?? data)
  return profile
}

function findArrayByKeys(data, keys, depth = 0) {
  if (!data || typeof data !== 'object' || depth > 10) return null

  if (!Array.isArray(data)) {
    for (const key of keys) {
      if (Array.isArray(data[key])) return data[key]
    }
  }

  const children = Array.isArray(data) ? data : Object.values(data)

  for (const child of children) {
    if (child && typeof child === 'object') {
      const found = findArrayByKeys(child, keys, depth + 1)
      if (found) return found
    }
  }

  return null
}

export function getTimestamp(item) {
  const raw = item?.timestamp_ms ?? item?.timestamp

  const number = typeof raw === 'string' && raw.trim()
    ? Number(raw)
    : raw

  if (typeof number === 'number' && Number.isFinite(number)) {
    return number > 100000000000 ? number : number * 1000
  }

  if (typeof raw === 'string') {
    const parsed = Date.parse(raw)
    return Number.isNaN(parsed) ? null : parsed
  }

  return null
}

const RECORD_KEYS = {
  followers: ['relationships_followers'],
  following: ['relationships_following'],
  messages: ['messages'],
  likes: ['likes_media_likes', 'likes'],
  comments: [
    'comments_media_comments',
    'comments',
    'story_activities',
    'reels_comments',
  ],
}

export function categorize(jsonFiles) {
  const categories = {
    followers: [],
    following: [],
    messages: [],
    likes: [],
    comments: [],
  }

  for (const name of jsonFiles) {
    const path = name.toLowerCase().replace(/\\/g, '/')
    const file = path.split('/').pop()

    if (
      /(^|\/)connections\//.test(path) &&
      /^followers(_\d+)?\.json$/.test(file)
    ) {
      categories.followers.push(name)
    } else if (
      /(^|\/)connections\//.test(path) &&
      /^following(_\d+)?\.json$/.test(file)
    ) {
      categories.following.push(name)
    } else if (
      /(^|\/)messages\/inbox\/.+\/message_\d+\.json$/.test(path)
    ) {
      categories.messages.push(name)
    } else if (
      /(^|\/)your_instagram_activity\/likes\//.test(path) &&
      /^liked_posts?(_\d+)?\.json$/.test(file)
    ) {
      categories.likes.push(name)
    } else if (
      /(^|\/)your_instagram_activity\/comments\//.test(path) &&
      /^(post_comments(_\d+)?|reels_comments|hype)\.json$/.test(file)
    ) {
      categories.comments.push(name)
    }
  }

  return categories
}

export function resolveOwner(profile, senders) {
  const wanted = [
    profile.username,
    profile.name,
  ].map(normalizeName).filter(Boolean)

  const keys = new Set()

  for (const sender of senders.keys()) {
    if (wanted.includes(sender)) keys.add(sender)
  }

  if (keys.size > 0) return { keys, method: 'profile' }

  return { keys: new Set(), method: null }
}

const dayKey = (date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`

const STOP_WORDS = new Set(
  `
  si sau dar iar ca cu de din la in pe pentru este sunt era eram
  ai am are au a al ale lui ei lor mea meu ta tau te se sa s
  ce cum cand unde care cine nu da ba pai ok bine foarte
  mai mult putin tot toate ceva nimic aici acolo asa
  acest aceasta aceste acel acea acele unei unui
  un o niste intr unii unele mi ti ii le il ma m
  the and or but if then so to of in on at for from with
  is are was were be been being have has had do does did
  i you he she it we they me my your his her our their
  this that these those a an as not no yes just very
  what when where why how who which can could would should
  im ive dont didnt cant wont its youre thats there here
  okay yeah lol omg
  `.trim().split(/\s+/)
)

function getMessageText(message) {
  if (typeof message?.content === 'string') return fixEncoding(message.content)

  if (Array.isArray(message?.content)) {
    return message.content
      .filter((part) => typeof part === 'string')
      .map(fixEncoding)
      .join(' ')
  }

  return ''
}

function getArrayLength(value) {
  return Array.isArray(value) ? value.length : 0
}

function countMedia(message) {
  return {
    photos: getArrayLength(message?.photos),
    videos: getArrayLength(message?.videos),
    audio: getArrayLength(message?.audio_files),
  }
}

function collectWords(text, wordCounts) {
  const words = text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) || []

  for (const original of words) {
    const display = original.toLocaleLowerCase('ro').trim()
    const normalized = normalizeName(display)

    if (
      normalized.length < 3 ||
      /^\d+$/.test(normalized) ||
      STOP_WORDS.has(normalized)
    ) continue

    const current = wordCounts.get(normalized)

    if (current) {
      current.count++
    } else {
      wordCounts.set(normalized, { word: display, count: 1 })
    }
  }
}

function collectEmojis(text, emojiCounts) {
  let emojis = []

  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('ro', { granularity: 'grapheme' })

    emojis = [...segmenter.segment(text)]
      .map((part) => part.segment)
      .filter((part) =>
        /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(part)
      )
  } else {
    emojis = text.match(
      /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu
    ) || []
  }

  for (const emoji of emojis) {
    emojiCounts.set(emoji, (emojiCounts.get(emoji) || 0) + 1)
  }
}

function getTopItems(map, limit = 8, keyName = 'name') {
  return [...map.entries()]
    .map(([key, value]) => ({
      [keyName]: key,
      count: typeof value === 'number' ? value : value.count,
      ...(typeof value === 'object' ? value : {}),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

function findTopPerson(conversationCounts, ownerKeys, convoMeta) {
  if (!ownerKeys.size) return null

  const people = new Map()

  for (const [conversation, count] of conversationCounts) {
    const meta = convoMeta.get(conversation)

    if (!meta || meta.isGroup) continue

    const otherParticipants = (meta.participants || []).filter((person) => {
      const normalized = normalizeName(person)
      return normalized && !ownerKeys.has(normalized)
    })

    if (otherParticipants.length !== 1) continue

    const name = otherParticipants[0]
    const key = normalizeName(name)

    if (!key) continue

    const existing = people.get(key)

    if (existing) {
      existing.count += count
    } else {
      people.set(key, { name, count })
    }
  }

  return [...people.values()].sort((a, b) => b.count - a.count)[0] || null
}

function buildRecap(messages, ownerKeys, convoMeta) {
  const total = messages.length
  const ownerKnown = ownerKeys.size > 0

  if (!total) return null

  let minTs = Infinity
  let maxTs = -Infinity

  for (const message of messages) {
    minTs = Math.min(minTs, message.ts)
    maxTs = Math.max(maxTs, message.ts)
  }

  const focusYear = new Date(maxTs).getFullYear()

  const monthly = Array(12).fill(0)
  const hours = Array(24).fill(0)
  const weekdays = Array(7).fill(0)

  const perDay = new Map()
  const perConvo = new Map()
  const perConvoYear = new Map()

  const wordCounts = new Map()
  const emojiCounts = new Map()

  let sent = 0
  let yearMessages = 0
  let photos = 0
  let videos = 0
  let audio = 0
  let wordsAnalyzed = 0

  for (const message of messages) {
    const date = new Date(message.ts)
    const isOwner = ownerKnown && ownerKeys.has(message.sender)
    const isFocusYear = date.getFullYear() === focusYear

    if (isOwner) sent++

    if (isFocusYear) {
      yearMessages++
      monthly[date.getMonth()]++

      const text = message.content || ''

      collectWords(text, wordCounts)
      collectEmojis(text, emojiCounts)

      wordsAnalyzed += (
        text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) || []
      ).length

      photos += message.photos || 0
      videos += message.videos || 0
      audio += message.audio || 0

      const key = dayKey(date)
      perDay.set(key, (perDay.get(key) || 0) + 1)

      if (isOwner || !ownerKnown) {
        hours[date.getHours()]++
        weekdays[(date.getDay() + 6) % 7]++
      }

      perConvoYear.set(
        message.convo,
        (perConvoYear.get(message.convo) || 0) + 1
      )
    }

    perConvo.set(
      message.convo,
      (perConvo.get(message.convo) || 0) + 1
    )
  }

  const dayStamps = [...perDay.keys()]
    .map((key) => {
      const [year, month, day] = key.split('-').map(Number)
      return Math.round(Date.UTC(year, month - 1, day) / 86400000)
    })
    .sort((a, b) => a - b)

  let streak = 0
  let longestStreak = 0

  for (let i = 0; i < dayStamps.length; i++) {
    streak = i > 0 && dayStamps[i] === dayStamps[i - 1] + 1
      ? streak + 1
      : 1

    longestStreak = Math.max(longestStreak, streak)
  }

  let busiestDay = null

  for (const [key, count] of perDay) {
    if (!busiestDay || count > busiestDay.count) {
      busiestDay = { key, count }
    }
  }

  if (busiestDay) {
    const [year, month, day] = busiestDay.key.split('-').map(Number)

    busiestDay = {
      date: new Date(year, month - 1, day).getTime(),
      count: busiestDay.count,
    }
  }

  let privateTotal = 0
  let privateTop = 0
  let groups = 0

  for (const [conversation, count] of perConvoYear) {
    if (convoMeta.get(conversation)?.isGroup) {
      groups++
      continue
    }

    privateTotal += count
    privateTop = Math.max(privateTop, count)
  }

  const topPerson = findTopPerson(perConvoYear, ownerKeys, convoMeta)
  const archiveTopPerson = findTopPerson(perConvo, ownerKeys, convoMeta)

  const peakHour = hours.indexOf(Math.max(...hours))
  const peakMonth = monthly.indexOf(Math.max(...monthly))
  const totalHours = hours.reduce((sum, value) => sum + value, 0)

  const nightMessages =
    hours[22] + hours[23] +
    hours.slice(0, 6).reduce((sum, value) => sum + value, 0)

  const nightShare = totalHours ? nightMessages / totalHours : 0

  return {
    total,
    yearMessages,
    sent: ownerKnown ? sent : null,
    received: ownerKnown ? total - sent : null,
    ownerKnown,
    minTs,
    maxTs,
    focusYear,

    monthly,
    peakMonth,

    hours,
    peakHour,
    hoursScopeIsOwner: ownerKnown,

    weekdays,
    peakWeekday: weekdays.indexOf(Math.max(...weekdays)),
    nightShare,

    activeDays: perDay.size,
    longestStreak,
    busiestDay,

    conversations: perConvoYear.size,
    groups,
    privateTopShare: privateTotal ? privateTop / privateTotal : null,

    topWords: getTopItems(wordCounts, 8, 'word'),
    topEmojis: getTopItems(emojiCounts, 8, 'emoji'),
    wordsAnalyzed,

    topPerson,
    archiveTopPerson,

    media: {
      photos,
      videos,
      audio,
      total: photos + videos + audio,
    },

    archiveConversations: perConvo.size,
  }
}

export async function analyzeArchive(zip, onProgress = () => {}) {
  const allFiles = Object.keys(zip.files).filter(
    (name) => !zip.files[name].dir
  )

  const jsonFiles = allFiles.filter(
    (name) => name.toLowerCase().endsWith('.json')
  )

  const categories = categorize(jsonFiles)

  let profile = { username: '', name: '' }

  const profileFiles = jsonFiles.filter((name) =>
    /(^|\/)(personal_information|profile_information)\.json$/i.test(name)
  )

  for (const path of profileFiles) {
    try {
      const data = JSON.parse(await zip.files[path].async('string'))
      const found = extractProfile(data)

      if (found.username || found.name) {
        profile = found
        break
      }
    } catch {
      // Încearcă următorul fișier de profil.
    }
  }

  const stats = {}
  const messages = []
  const senders = new Map()
  const convoMeta = new Map()

  let unreadableFiles = 0
  let unclassified = 0
  let totalMessages = 0
  let readableMessageFiles = 0

  const totalWork = Object.values(categories).flat().length
  let done = 0

  for (const [category, files] of Object.entries(categories)) {
    let totalRecords = 0
    let readableFiles = 0

    for (const fileName of files) {
      done++

      try {
        const json = JSON.parse(await zip.files[fileName].async('string'))
        const records = findArrayByKeys(json, RECORD_KEYS[category])

        if (!records) {
          unreadableFiles++
          continue
        }

        totalRecords += records.length
        readableFiles++

        if (category === 'messages') {
          readableMessageFiles++

          const conversation = fileName
            .replace(/\\/g, '/')
            .split('/')
            .slice(0, -1)
            .join('/')

          const meta = convoMeta.get(conversation) || {
            isGroup: false,
            participants: [],
          }

          if (Array.isArray(json.participants)) {
            if (json.participants.length > 2) meta.isGroup = true

            meta.participants = json.participants
              .map((person) => fixEncoding(person?.name || '').trim())
              .filter(Boolean)
          }

          convoMeta.set(conversation, meta)

          for (const message of records) {
            totalMessages++

            const sender = normalizeName(message?.sender_name)
            const timestamp = getTimestamp(message)

            if (!sender || timestamp === null) {
              unclassified++
              continue
            }

            if (!senders.has(sender)) {
              senders.set(sender, { convos: new Set() })
            }

            senders.get(sender).convos.add(conversation)

            const media = countMedia(message)

            messages.push({
              sender,
              ts: timestamp,
              convo: conversation,
              content: getMessageText(message),
              photos: media.photos,
              videos: media.videos,
              audio: media.audio,
            })
          }
        }
      } catch (error) {
        console.warn(`Nu am putut citi fișierul ${fileName}.`, error)
        unreadableFiles++
      }

      onProgress(done, totalWork)
      await new Promise((resolve) => setTimeout(resolve, 0))
    }

    stats[category] = {
      count: readableFiles > 0 ? totalRecords : null,
      filesFound: files.length,
      readableFiles,
    }
  }

  onProgress(totalWork, totalWork)

  const owner = resolveOwner(profile, senders)
  const recap = buildRecap(messages, owner.keys, convoMeta)
  const sent = recap?.sent ?? 0

  messages.length = 0

  return {
    totalJson: jsonFiles.length,
    foundFiles: totalWork,
    stats,
    unreadableFiles,
    totalMessages,

    sentMessages: sent,
    receivedMessages: recap?.received ?? 0,
    unclassifiedMessages: unclassified,

    accountDetected: owner.keys.size > 0,
    ownerMethod: owner.method,
    messageAttributionReliable: owner.method === 'profile',

    conversationCount: recap?.conversations ?? 0,
    hasMessageFiles: readableMessageFiles > 0,

    busiestMonth: recap && Math.max(...recap.monthly) > 0
      ? {
          name: `${MONTH_NAMES[recap.peakMonth]} ${recap.focusYear}`,
          count: recap.monthly[recap.peakMonth],
        }
      : null,

    recap,
  }
}
