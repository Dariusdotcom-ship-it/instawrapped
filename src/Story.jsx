
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MONTH_NAMES } from './lib/instagramParser'
import './Story.css'
import './StoryMotion.css'

const SLIDE_MS = 7000
const INSTAGRAM_URL = 'https://www.instagram.com/dariusfrommars/'

const THEMES = [
  ['#1b1035', '#6a2bd9', '#ff4f9a'],
  ['#0e1b3d', '#2a6bff', '#7be0ff'],
  ['#2a0f2e', '#d6338a', '#ffb06b'],
  ['#08261f', '#14a37f', '#d4ff6b'],
  ['#2d0f0f', '#ff5a3c', '#ffd36b'],
  ['#12122b', '#8a4bff', '#37e3c4'],
]

const WEEKDAYS = [
  'luni', 'marți', 'miercuri', 'joi',
  'vineri', 'sâmbătă', 'duminică',
]

const nf = (n) => Number(n || 0).toLocaleString('ro-RO')

const fmtDate = (ts) =>
  new Date(ts).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

const fmtHour = (h) => `${String(h).padStart(2, '0')}:00`

const CONFETTI = Array.from({ length: 55 }, (_, k) => ({
  x: `${(k * 37) % 100}%`,
  d: `${3 + (k % 6)}s`,
  t: `${(k % 9) * 0.3}s`,
  c: ['#fff', '#ffd36b', '#ff4f9a', '#7be0ff', '#b9ffdf'][k % 5],
  size: `${5 + (k % 5)}px`,
}))

const SPARKLES = Array.from({ length: 18 }, (_, k) => ({
  x: `${(k * 53) % 100}%`,
  y: `${(k * 31) % 100}%`,
  delay: `${(k % 8) * -0.5}s`,
  size: `${3 + (k % 4)}px`,
}))

function persona(hour) {
  if (hour <= 4) {
    return ['Bufnița de noapte', 'Cele mai multe conversații au loc după miezul nopții.']
  }
  if (hour <= 8) {
    return ['Matinalul', 'Îți începi conversațiile înainte să se trezească ceilalți.']
  }
  if (hour <= 12) {
    return ['Omul de dimineață', 'Dimineața este momentul tău de vorbit.']
  }
  if (hour <= 17) {
    return ['Ritmul de după-amiază', 'După-amiaza este perioada ta de activitate.']
  }
  if (hour <= 21) {
    return ['Seara e a ta', 'După program, conversațiile prind viață.']
  }
  return ['Noctambulul', 'Conversațiile continuă chiar și după ce se lasă noaptea.']
}

function buildCards(a) {
  const r = a.recap
  const cards = []

  if (!r || !r.total) return cards

  const period = `${fmtDate(r.minTs)} – ${fmtDate(r.maxTs)}`
  const [personaTitle, personaText] = persona(r.peakHour)
  const peakMonth = MONTH_NAMES[r.peakMonth]
  const busiestDay = r.busiestDay

  cards.push({
    id: 'intro',
    kicker: 'INSTAWRAPPED',
    big: String(r.focusYear),
    title: 'Povestea ta, în câteva slide-uri.',
    text: 'Am analizat arhiva ta. Hai să vedem ce am descoperit.',
    share: false,
  })

  cards.push({
    id: 'total',
    kicker: 'TOTAL MESAJE',
    big: r.total,
    title: 'mesaje în arhiva ta',
    text: `Adunate din ${nf(r.archiveConversations ?? r.conversations)} conversații${r.groups ? `, dintre care ${nf(r.groups)} de grup` : ''}.`,
  })

  if (r.yearMessages > 0) {
    cards.push({
      id: 'year-total',
      kicker: `MESAJELE DIN ${r.focusYear}`,
      big: r.yearMessages,
      title: 'mesaje în anul analizat',
      text: 'Acesta este totalul mesajelor din anul cel mai recent prezent în arhiva ta.',
    })
  }

  if (r.ownerKnown) {
    const pct = r.total > 0 ? Math.round((r.sent / r.total) * 100) : 0

    cards.push({
      id: 'split',
      kicker: 'TU VS. RESTUL LUMII',
      big: `${pct}%`,
      visual: 'split',
      title: 'din mesaje au fost trimise de tine',
      text: `Ai trimis ${nf(r.sent)} mesaje și ai primit ${nf(r.received)}.`,
    })
  }

  if (Math.max(...r.monthly) > 0) {
    cards.push({
      id: 'months',
      kicker: `ANUL ${r.focusYear}, LUNĂ DE LUNĂ`,
      big: peakMonth,
      visual: 'months',
      title: 'a fost luna ta cea mai activă',
      text: `${nf(r.monthly[r.peakMonth])} mesaje într-o singură lună.`,
    })
  }

  cards.push({
    id: 'hours',
    kicker: r.hoursScopeIsOwner ? 'CEASUL TĂU' : 'CEASUL CONVERSAȚIILOR',
    big: fmtHour(r.peakHour),
    visual: 'hours',
    title: personaTitle,
    text: `${personaText} Ziua cea mai activă: ${WEEKDAYS[r.peakWeekday]}.`,
  })

  if (r.nightShare > 0.05) {
    cards.push({
      id: 'night',
      kicker: 'DUPĂ LĂSAREA NOPȚII',
      big: `${Math.round(r.nightShare * 100)}%`,
      title: 'din activitate a avut loc între 22:00 și 05:59',
      text: 'Se pare că unele conversații nu țin cont de oră.',
    })
  }

  cards.push({
    id: 'active-days',
    kicker: 'PREZENȚĂ CONSTANTĂ',
    big: r.activeDays,
    title: 'zile în care ai avut conversații',
    text: 'Zile diferite în care arhiva înregistrează cel puțin un mesaj.',
  })

  cards.push({
    id: 'streak',
    kicker: 'CONSECVENȚĂ',
    big: r.longestStreak,
    title: r.longestStreak === 1
      ? 'zi la rând cu mesaje'
      : 'zile consecutive cu mesaje',
    text: busiestDay
      ? `Cea mai aglomerată zi a fost ${fmtDate(busiestDay.date)}, cu ${nf(busiestDay.count)} mesaje.`
      : 'Ai avut conversații în mai multe zile ale anului.',
  })

  if (busiestDay) {
    cards.push({
      id: 'busiest-day',
      kicker: 'ZIUA RECORD',
      big: nf(busiestDay.count),
      title: 'mesaje într-o singură zi',
      text: `Recordul tău a fost înregistrat pe ${fmtDate(busiestDay.date)}.`,
    })
  }

  if (
    Array.isArray(r.weekdays) &&
    r.weekdays.some((number) => number > 0)
  ) {
    const weekdayIndex = r.peakWeekday

    cards.push({
      id: 'weekday',
      kicker: 'ZIUA TA PREFERATĂ',
      big: WEEKDAYS[weekdayIndex],
      title: 'este ziua în care ai fost cel mai activ',
      text: `${nf(r.weekdays[weekdayIndex])} mesaje au fost înregistrate în această zi a săptămânii.`,
    })
  }

  if (Array.isArray(r.topWords) && r.topWords.length > 0) {
    cards.push({
      id: 'top-words',
      kicker: 'VOCABULARUL TĂU',
      big: r.topWords[0].word,
      title: 'cuvântul pe care l-ai folosit cel mai des',
      text: `Am analizat ${nf(r.wordsAnalyzed)} cuvinte din mesajele tale. Iată topul:`,
      lines: r.topWords.slice(0, 5).map((item) => [
        item.word,
        `${nf(item.count)} utilizări`,
      ]),
    })
  }

  if (Array.isArray(r.topEmojis) && r.topEmojis.length > 0) {
    cards.push({
      id: 'top-emoji',
      kicker: 'EMOJI-UL ANULUI',
      big: r.topEmojis[0].emoji,
      title: 'emoji-ul pe care l-ai folosit cel mai mult',
      text: `A apărut de ${nf(r.topEmojis[0].count)} ori în mesajele analizate.`,
      lines: r.topEmojis.slice(0, 5).map((item) => [
        item.emoji,
        `${nf(item.count)} utilizări`,
      ]),
    })
  }

  // Persoana cu cele mai multe mesaje din întreaga arhivă.
  if (r.archiveTopPerson?.name && r.archiveTopPerson.count > 0) {
    cards.push({
      id: 'top-person',
      kicker: 'PERSOANA NUMĂRUL 1',
      big: r.archiveTopPerson.name,
      title: 'cea mai prezentă persoană din arhiva ta',
      text: `Ați schimbat ${nf(r.archiveTopPerson.count)} mesaje în perioada arhivei analizate.`,
      share: false,
    })
  }

  // Persoana cu cele mai multe mesaje în anul analizat.
  if (r.topPerson?.name && r.topPerson.count > 0) {
    cards.push({
      id: 'top-person-year',
      kicker: `PERSOANA ANULUI ${r.focusYear}`,
      big: r.topPerson.name,
      title: 'cu această persoană ai vorbit cel mai mult',
      text: `Ați schimbat ${nf(r.topPerson.count)} mesaje în anul analizat.`,
      share: false,
    })
  }

  if (r.privateTopShare !== null && r.privateTopShare > 0) {
    cards.push({
      id: 'circle',
      kicker: 'CERCUL TĂU',
      big: `${Math.round(r.privateTopShare * 100)}%`,
      title: 'din mesajele private au fost într-o singură conversație',
      text: 'Nu afișăm nume sau conținutul conversațiilor tale.',
    })
  }

  if (r.groups > 0) {
    cards.push({
      id: 'groups',
      kicker: 'GAȘCA TA',
      big: nf(r.groups),
      title: 'conversații de grup găsite',
      text: 'Am identificat grupurile din arhivă pe baza participanților. Numărul reprezintă conversații, nu persoane.',
    })
  }

  if (r.media?.total > 0) {
    cards.push({
      id: 'media',
      kicker: 'AMINTIRI DISTRIBUITE',
      big: nf(r.media.total),
      title: 'fișiere media identificate',
      text: 'Fotografii, videoclipuri și fișiere audio găsite în mesajele din anul analizat.',
      lines: [
        ['Fotografii', nf(r.media.photos)],
        ['Videoclipuri', nf(r.media.videos)],
        ['Fișiere audio', nf(r.media.audio)],
      ],
    })
  }

  const followers = a.stats?.followers?.count
  const following = a.stats?.following?.count

  if (
    followers !== null &&
    followers !== undefined &&
    following !== null &&
    following !== undefined
  ) {
    cards.push({
      id: 'people',
      kicker: 'REȚEAUA TA',
      big: nf(followers),
      title: 'urmăritori în arhiva ta',
      text: `Urmărești ${nf(following)} conturi. Numerele reflectă perioada exportului.`,
    })
  }

  const likes = a.stats?.likes?.count
  const comments = a.stats?.comments?.count

  if (likes !== null && likes !== undefined) {
    cards.push({
      id: 'taps',
      kicker: 'INIMIOARE ȘI COMENTARII',
      big: nf(likes),
      title: 'postări apreciate',
      text: comments !== null && comments !== undefined
        ? `Ai lăsat și ${nf(comments)} comentarii.`
        : 'Comentariile nu au fost găsite în arhiva ta.',
    })
  } else if (comments !== null && comments !== undefined) {
    cards.push({
      id: 'taps',
      kicker: 'COMENTARII',
      big: nf(comments),
      title: 'comentarii identificate',
      text: 'Numărul aprecierilor nu a putut fi determinat din această arhivă.',
    })
  }

  cards.push({
    id: 'final',
    kicker: `INSTAWRAPPED ${r.focusYear}`,
    big: 'Asta a fost povestea ta.',
    final: true,
    title: '',
    lines: [
      ['Total mesaje', nf(r.total)],
      r.ownerKnown && ['Trimise de tine', nf(r.sent)],
      ['Conversații în anul analizat', nf(r.conversations)],
      ['Luna cea mai activă', peakMonth],
      ['Ora de vârf', fmtHour(r.peakHour)],
      ['Zile active', nf(r.activeDays)],
      ['Serie maximă', `${nf(r.longestStreak)} zile`],
      r.topWords?.[0] && ['Cuvântul anului', r.topWords[0].word],
      r.topEmojis?.[0] && ['Emoji-ul anului', r.topEmojis[0].emoji],
    ].filter(Boolean),
  })

  return cards.map((card, index) => ({
    ...card,
    theme: THEMES[index % THEMES.length],
    period,
  }))
}

function useCountUp(target, enabled) {
  const [value, setValue] = useState(enabled ? 0 : target)

  useEffect(() => {
    if (
      !enabled ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setValue(target)
      return
    }

    let raf
    let start

    const step = (time) => {
      start ??= time
      const progress = Math.min(1, (time - start) / 1400)
      const eased = 1 - (1 - progress) ** 4

      setValue(Math.round(target * eased))

      if (progress < 1) {
        raf = requestAnimationFrame(step)
      }
    }

    raf = requestAnimationFrame(step)

    return () => cancelAnimationFrame(raf)
  }, [target, enabled])

  return value
}

function Visual({ card, r }) {
  if (card.visual === 'months') {
    const max = Math.max(...r.monthly, 1)

    return (
      <div className="vis-months">
        {r.monthly.map((number, index) => (
          <div className="vis-month" key={index}>
            <i
              className={index === r.peakMonth ? 'peak' : ''}
              style={{
                height: `${Math.max(4, (number / max) * 100)}%`,
                animationDelay: `${300 + index * 60}ms`,
              }}
            />
            <span>{MONTH_NAMES[index][0]}</span>
          </div>
        ))}
      </div>
    )
  }

  if (card.visual === 'hours') {
    const max = Math.max(...r.hours, 1)

    return (
      <svg
        className="vis-hours"
        viewBox="0 0 240 240"
        aria-label="Activitatea pe ore"
      >
        {r.hours.map((number, hour) => {
          const angle = (hour / 24) * Math.PI * 2 - Math.PI / 2
          const length = 14 + (number / max) * 62

          return (
            <line
              key={hour}
              pathLength="1"
              className={hour === r.peakHour ? 'peak' : ''}
              style={{ animationDelay: `${300 + hour * 35}ms` }}
              x1={120 + Math.cos(angle) * 36}
              y1={120 + Math.sin(angle) * 36}
              x2={120 + Math.cos(angle) * (36 + length)}
              y2={120 + Math.sin(angle) * (36 + length)}
            />
          )
        })}
        {(() => {
          const a = (r.peakHour / 24) * Math.PI * 2 - Math.PI / 2
          const d = 36 + 14 + (r.hours[r.peakHour] / max) * 62 + 14

          return (
            <circle
              className="peak-dot"
              cx={120 + Math.cos(a) * d}
              cy={120 + Math.sin(a) * d}
              r="5"
            />
          )
        })()}
        {[['00', 120, 8], ['06', 236, 124], ['12', 120, 244], ['18', 4, 124]].map(
          ([label, x, y]) => (
            <text key={label} className="tick" x={x} y={y} textAnchor="middle">
              {label}
            </text>
          )
        )}
        <text x="120" y="126" textAnchor="middle">24h</text>
      </svg>
    )
  }

  if (card.visual === 'split') {
    return (
      <div className="vis-split">
        <i style={{ width: `${(r.sent / r.total) * 100}%` }} />
      </div>
    )
  }

  return null
}

function wrap(ctx, text, x, y, maxWidth, lineHeight) {
  let line = ''

  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word

    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y)
      line = word
      y += lineHeight
    } else {
      line = test
    }
  }

  if (line) ctx.fillText(line, x, y)

  return y + lineHeight
}

async function shareCard(card) {
  if (card.share === false) return

  await document.fonts?.ready

  const width = 1080
  const height = 1920
  const canvas = document.createElement('canvas')

  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const [color1, color2, color3] = card.theme
  const gradient = ctx.createLinearGradient(0, 0, width, height)

  gradient.addColorStop(0, color1)
  gradient.addColorStop(0.55, color2)
  gradient.addColorStop(1, color3)

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const glow = ctx.createRadialGradient(
    width * 0.78, height * 0.2, 0,
    width * 0.78, height * 0.2, 650
  )
  glow.addColorStop(0, `${color3}88`)
  glow.addColorStop(1, `${color3}00`)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = '#fff'
  ctx.textAlign = 'left'

  const font = (weight, size) => {
    ctx.font = `${weight} ${size}px Outfit, "DM Sans", sans-serif`
  }

  font(700, 38)
  ctx.globalAlpha = 0.8
  ctx.fillText(card.kicker, 90, 200)
  ctx.globalAlpha = 1

  let y = 700

  const big = typeof card.big === 'number'
    ? nf(card.big)
    : String(card.big)

  const bigSize = big.length > 18 ? 90 : big.length > 9 ? 120 : big.length > 5 ? 200 : 300

  font(800, bigSize)
  y = wrap(ctx, big, 90, y, width - 180, bigSize * 1.1) + 20

  if (card.title) {
    font(700, 62)
    y = wrap(ctx, card.title, 90, y, width - 180, 76) + 20
  }

  if (card.text) {
    font(500, 42)
    ctx.globalAlpha = 0.9
    y = wrap(ctx, card.text, 90, y, width - 180, 58)
    ctx.globalAlpha = 1
  }

  if (card.lines) {
    card.lines.forEach(([label, value], index) => {
      font(500, 40)
      ctx.globalAlpha = 0.8
      ctx.fillText(label, 90, y + 50 + index * 90)
      ctx.globalAlpha = 1

      font(800, 46)
      ctx.textAlign = 'right'
      ctx.fillText(value, width - 90, y + 50 + index * 90)
      ctx.textAlign = 'left'
    })
  }

  font(700, 40)
  ctx.fillText('instawrapped.', 90, height - 150)

  font(500, 28)
  ctx.globalAlpha = 0.7
  ctx.fillText(
    `Date din arhiva exportată · ${card.period}`,
    90,
    height - 100,
    width - 180
  )

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  )

  if (!blob) return

  const file = new File(
    [blob],
    `instawrapped-${card.id}.png`,
    { type: 'image/png' }
  )

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: 'InstaWrapped',
      })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = file.name
  link.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Story({ analysis, onClose }) {
  const cards = useMemo(() => buildCards(analysis), [analysis])

  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touch = useRef(null)

  const card = cards[index]
  const last = index === cards.length - 1

  const go = useCallback(
    (direction) => {
      setIndex((current) =>
        Math.min(
          cards.length - 1,
          Math.max(0, current + direction)
        )
      )
    },
    [cards.length]
  )

  const count = useCountUp(
    typeof card?.big === 'number' ? card.big : 0,
    typeof card?.big === 'number'
  )

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'ArrowRight' || event.key === ' ') go(1)
      if (event.key === 'ArrowLeft') go(-1)
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [go, onClose])

  if (!card) return null

  const [color1, color2, color3] = card.theme

  const bigText = typeof card.big === 'number'
    ? nf(count)
    : card.big

  const ticker = Array(5).fill(card.kicker).join('  ✦  ')
  const isPersonCard = card.id.startsWith('top-person')

  // Numele scurte primesc mai mult spatiu; cele lungi se adapteaza.
  const personLength = String(bigText).length
  const personFontSize = personLength <= 10
    ? 'clamp(58px, 15vw, 112px)'
    : personLength <= 16
      ? 'clamp(48px, 12vw, 88px)'
      : personLength <= 23
        ? 'clamp(40px, 10vw, 72px)'
        : 'clamp(34px, 8vw, 58px)'

  const rise = (number) => ({ '--i': number })

  const handlePointerMove = (event) => {
    if (event.pointerType === 'touch') return

    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height

    event.currentTarget.style.setProperty('--pointer-x', `${(x - 0.5) * 2}`)
    event.currentTarget.style.setProperty('--pointer-y', `${(y - 0.5) * 2}`)
  }

  return (
    <div
      className={`story ${paused ? 'paused' : ''} story-${card.id}`}
      role="dialog"
      aria-label="Retrospectiva ta InstaWrapped"
      style={{
        background: `linear-gradient(145deg, ${color1}, ${color2} 58%, ${color3})`,
        '--ms': `${SLIDE_MS}ms`,
        '--accent': color3,
      }}
      onPointerMove={handlePointerMove}
      onPointerDown={() => setPaused(true)}
      onPointerUp={() => setPaused(false)}
      onPointerLeave={() => setPaused(false)}
      onPointerCancel={() => setPaused(false)}
      onTouchStart={(event) => {
        touch.current = event.touches[0].clientX
      }}
      onTouchEnd={(event) => {
        if (touch.current === null) return

        const distance = event.changedTouches[0].clientX - touch.current

        if (Math.abs(distance) > 50) {
          go(distance < 0 ? 1 : -1)
        }

        touch.current = null
      }}
    >
      <div className="story-atmosphere" aria-hidden="true">
        <div className="story-orb story-orb-one" />
        <div className="story-orb story-orb-two" />
        <div className="story-orb story-orb-three" />
        <div className="story-grid" />

        {SPARKLES.map((sparkle, number) => (
          <i
            className="story-sparkle"
            key={number}
            style={{
              '--x': sparkle.x,
              '--y': sparkle.y,
              '--delay': sparkle.delay,
              '--size': sparkle.size,
            }}
          />
        ))}
      </div>

      <div className="story-bars">
        {cards.map((_, number) => (
          <span
            key={number}
            className={
              number < index || (number === index && last)
                ? 'done'
                : number === index
                  ? 'active'
                  : ''
            }
          >
            <b
              onAnimationEnd={() => {
                if (number === index && !last && !paused) go(1)
              }}
            />
          </span>
        ))}
      </div>

      <button
        className="story-close"
        onClick={onClose}
        aria-label="Închide"
      >
        ✕
      </button>

      <button
        className="story-tap left"
        onClick={() => go(-1)}
        aria-label="Înapoi"
      />

      <button
        className="story-tap right"
        onClick={() => go(1)}
        aria-label="Înainte"
      />

      <div className="story-deco" key={`d-${card.id}`}>
        <i />
        <i />
        <i />
      </div>

      <div className="story-marquee" key={`m-${card.id}`}>
        <span>{ticker} ✦ {ticker} ✦</span>
      </div>

      {card.final && (
        <div className="confetti">
          {CONFETTI.map((piece, number) => (
            <i
              key={number}
              style={{
                '--x': piece.x,
                '--d': piece.d,
                '--t': piece.t,
                '--c': piece.c,
                '--size': piece.size,
              }}
            />
          ))}
        </div>
      )}

      <div className="story-card" key={card.id}>
        <span className="story-kicker rise" style={rise(0)}>
          {card.kicker}
        </span>

        <div
          className={[
            'story-big',
            String(bigText).length > 8 && !isPersonCard ? 'small' : '',
            card.id === 'top-emoji' ? 'emoji-big' : '',
            isPersonCard ? 'person-big' : '',
          ].filter(Boolean).join(' ')}
          style={isPersonCard ? {
            fontSize: personFontSize,
            lineHeight: 1,
            overflowWrap: 'break-word',
            wordBreak: 'normal',
            textWrap: 'balance',
          } : undefined}
        >
          {bigText}
        </div>

        {card.title && (
          <h2 className="rise" style={rise(3)}>
            {card.title}
          </h2>
        )}

        {card.text && (
          <p className="rise" style={rise(4)}>
            {card.text}
          </p>
        )}

        <Visual card={card} r={analysis.recap} />

        {card.lines && (
          <dl className="story-lines">
            {card.lines.map(([label, value], number) => (
              <div
                className="rise"
                style={rise(4 + number)}
                key={label}
              >
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="story-foot">
        <small>
          Date din arhiva exportată · {card.period} · Ține apăsat ca să oprești
        </small>

        <div className="story-actions">
          {card.share !== false && (
            <button onClick={() => shareCard(card)}>
              Distribuie cardul ↗
            </button>
          )}

          {!last ? (
            <button className="solid" onClick={() => go(1)}>
              Mai departe →
            </button>
          ) : (
            <button className="solid" onClick={() => setIndex(0)}>
              Ia-o de la capăt ↺
            </button>
          )}
        </div>

        {last && (
          <a
            className="story-instagram-cta"
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onPointerDown={(event) => event.stopPropagation()}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '9px',
              width: '100%',
              boxSizing: 'border-box',
              marginTop: '13px',
              padding: '13px 16px',
              borderRadius: '14px',
              border: '1px solid #ffffff65',
              background: 'linear-gradient(100deg, #ffffff25, #ffffff12)',
              color: '#fff',
              fontSize: '14px',
              fontWeight: 800,
              textAlign: 'center',
              textDecoration: 'none',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              boxShadow: '0 8px 28px #00000020',
            }}
          >
            <span>Ți-a plăcut InstaWrapped?</span>
            <span style={{ color: '#fff', textDecoration: 'underline' }}>
              Urmărește-mă @dariusfrommars ↗
            </span>
          </a>
        )}
      </div>
    </div>
  )
}
