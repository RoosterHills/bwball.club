import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const clip = (value, max = 600) => String(value ?? '').slice(0, max);

const listOf = (value, max = 8) =>
  Array.isArray(value)
    ? value.slice(0, max).map((item) => clip(item, 160)).filter(Boolean)
    : [];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = clip(body.action, 40);

    if (action === 'reviewPhoto') {
      const imageUrl = clip(body.imageUrl, 600);
      if (!imageUrl || imageUrl.length < 8 || /^(javascript|data|file):/i.test(imageUrl)) {
        return Response.json({ error: 'A photo is required' }, { status: 400 });
      }
      const name = clip(body.name, 80);
      const positions = clip(body.positions, 80);
      const cardType = clip(body.cardType, 40);

      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are the Trading Card Coach for BWBall.club, a youth baseball club. A family is building a premium collectible trading card for ${name || 'a player'}${positions ? ` who plays ${positions}` : ''}. The card type is ${cardType || 'career'}.

Look at the attached photo and judge whether it works on the front of a 3:4 trading card. Most photos are action shots (pitching, batting, fielding, sliding, celebrating), portraits, or wide team photos.

Score the photo 0-100 for card use. Consider: sharpness, whether the athlete is clearly the subject, how much of the athlete is visible, lighting, background clutter, and whether it will crop cleanly into a tall card frame.

Then pick the crop that fits best:
- "headshot" when the face and shoulders are clear and close
- "action" when the athlete is mid-play and the body reads well
- "full" when the whole body or a wider scene should stay visible

Explain everything in plain, friendly language a 12-year-old and their grandparents understand. No jargon. Two or three short notes at most.`,
        file_urls: [imageUrl],
        response_json_schema: {
          type: 'object',
          properties: {
            score: { type: 'number' },
            verdict: { type: 'string' },
            notes: { type: 'array', items: { type: 'string' } },
            crop: { type: 'string', enum: ['headshot', 'action', 'full'] },
          },
          required: ['score', 'verdict', 'notes', 'crop'],
        },
      });

      return Response.json(result);
    }

    if (action === 'recommendStats') {
      const stats = Array.isArray(body.stats)
        ? body.stats.slice(0, 60).map((stat) => ({
            key: clip(stat?.key, 40),
            label: clip(stat?.label, 60),
            value: clip(stat?.value, 24),
          }))
        : [];
      if (!stats.length) return Response.json({ error: 'No statistics available' }, { status: 400 });

      const favorites = listOf(body.favorites, 15);
      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are the Trading Card Coach for BWBall.club. Choose the four statistics to print on ${clip(body.name, 80) || 'this player'}'s ${clip(body.cardType, 40) || 'career'} trading card.

The player's positions: ${clip(body.positions, 80) || 'not recorded'}.
The family's saved favorite statistics: ${favorites.join(', ') || 'none saved'}.
Every statistic stored in the club's vault for this athlete:
${stats.map((stat) => `${stat.key} (${stat.label}): ${stat.value}`).join('\n')}

Pick exactly four keys that exist in that list. Prefer the family's favorites when they are available, then the numbers that best define this position (pitching numbers for a pitcher, hitting numbers for a position player, fielding for a defensive standout). Only use keys from the list. Give one short plain-language reason per pick, and one short note about the card.`,
        response_json_schema: {
          type: 'object',
          properties: {
            picks: {
              type: 'array',
              items: {
                type: 'object',
                properties: { key: { type: 'string' }, reason: { type: 'string' } },
                required: ['key', 'reason'],
              },
            },
            note: { type: 'string' },
          },
          required: ['picks', 'note'],
        },
      });

      return Response.json(result);
    }

    if (action === 'reviewCard') {
      const stats = listOf(body.stats, 6);
      const badges = listOf(body.badges, 5);
      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are the Trading Card Coach for BWBall.club. Review this trading card before it is generated.

Player: ${clip(body.name, 80)}
Card type: ${clip(body.cardType, 40)}
Theme: ${clip(body.theme, 60)}
Positions: ${clip(body.positions, 80)}
Photo verdict from your earlier review: ${clip(body.photoVerdict, 200) || 'not reviewed'}
Printed statistics: ${stats.join(', ') || 'none selected'}
Badges: ${badges.join(', ') || 'none'}
Seasons in the vault: ${clip(body.seasonCount, 6)}
Recruiting details on file: ${clip(body.recruitingReady, 10) === 'true' ? 'yes' : 'no'}

Score each part 0-100: photo (does the chosen photo suit this card type), stats (do these four numbers tell this athlete's story), readability (will the text read at card size), recruiting (how useful is this card to a college coach; score low for non-recruiting card types only if the card is meant for recruiting). Then give an overall score and two or three short, encouraging, plain-language notes a family can act on.`,
        response_json_schema: {
          type: 'object',
          properties: {
            photo: { type: 'number' },
            stats: { type: 'number' },
            readability: { type: 'number' },
            recruiting: { type: 'number' },
            overall: { type: 'number' },
            verdict: { type: 'string' },
            notes: { type: 'array', items: { type: 'string' } },
          },
          required: ['photo', 'stats', 'readability', 'recruiting', 'overall', 'verdict', 'notes'],
        },
      });

      return Response.json(result);
    }

    if (action === 'bestPhoto') {
      const candidates = Array.isArray(body.candidates)
        ? body.candidates
            .slice(0, 4)
            .map((item) => ({ image: clip(item?.image, 600), title: clip(item?.title, 80) }))
            .filter((item) => item.image && item.image.length > 7 && !/^(javascript|data|file):/i.test(item.image))
        : [];
      if (!candidates.length) return Response.json({ error: 'No photos to compare' }, { status: 400 });

      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are the Trading Card Coach for BWBall.club. You are looking at ${candidates.length} photos of ${clip(body.name, 80) || 'a player'}${clip(body.positions, 80) ? ` (${clip(body.positions, 80)})` : ''}, in the order they are attached.

Choose the single strongest photo for the front of a ${clip(body.cardType, 40) || 'career'} trading card. The front is a tall 3:4 frame, so the athlete needs to be clearly visible and the shot needs to crop cleanly.

Return the 1-based position of the best photo (1 for the first attachment, 2 for the second, and so on) and one short plain-language sentence telling the family why it is the strongest.`,
        file_urls: candidates.map((item) => item.image),
        response_json_schema: {
          type: 'object',
          properties: {
            index: { type: 'number' },
            reason: { type: 'string' },
          },
          required: ['index', 'reason'],
        },
      });

      const chosen = Number(result?.index);
      return Response.json({
        index: Number.isFinite(chosen) && chosen >= 1 && chosen <= candidates.length ? chosen : 1,
        reason: clip(result?.reason, 300),
      });
    }

    if (action === 'draftFact') {
      const statsList = listOf(body.stats, 8);
      const badgesList = listOf(body.badges, 4);
      const reply = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are writing the back-of-card highlight blurb for a youth sports trading card on BWBall.club (Big Walnut baseball & basketball).

Player: ${clip(body.name, 80) || 'Player'}
Team: ${clip(body.teamName, 80) || 'Big Walnut Ball Club'}
Positions: ${clip(body.positions, 80) || 'Athlete'}
Card type: ${clip(body.cardType, 40) || 'career'}
Season / Class: ${clip(body.season, 60) || 'Current season'}${body.gradYear ? ` · Class of ${clip(body.gradYear, 12)}` : ''}
Verified stats on this card: ${statsList.join(', ') || 'none selected'}
Badges/honors: ${badgesList.join(', ') || 'none'}

Write 1 to 2 crisp, upbeat sentences in classic Topps trading-card back style celebrating this athlete. Keep it under 42 words. Only mention numbers that appear in the verified stats list above — never invent stats, games, or awards. Return ONLY the blurb text with no quotes.`,
      });
      const fact = clip(typeof reply === 'string' ? reply : String(reply || ''), 320).replace(/^["']|["']$/g, '');
      return Response.json({ fact });
    }

    if (action === 'chat') {
      const messages = Array.isArray(body.messages)
        ? body.messages
            .slice(-8)
            .map((message) => `${message?.role === 'user' ? 'Family' : 'Coach'}: ${clip(message?.content, 800)}`)
            .join('\n')
        : '';
      if (!messages) return Response.json({ error: 'No message' }, { status: 400 });

      const reply = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are the Trading Card Coach for BWBall.club, a community youth baseball and basketball club. You help players, parents, grandparents and coaches build collectible trading cards.

The person you are helping is working on ${clip(body.name, 80) || 'a player'}, card type ${clip(body.cardType, 40) || 'career'}, positions ${clip(body.positions, 80) || 'not recorded'}.
Statistics available in the club vault: ${listOf(body.availableStats, 20).join(', ') || 'none yet'}.

ONLY refer to the real tabs and buttons in this Card Studio (never invent controls or features):
- 1. Type: choose from Career, Season, Recruiting, Milestone, Record holder, All-Star, Championship, Senior night, Alumni.
- 2. Photo: pick from Profile & tagged or Gallery, Upload a photo, tap "Coach, choose", pick Crop (Headshot / Action / Full body), and adjust Zoom & Pan Up/Down sliders.
- 3. Stats: pick Seasons on the back (single or multiple), toggle "Front of card" 3 key stats, tap "Coach's picks", or choose up to 4 stats from the vault.
- 4. Look: choose a Card theme (BW Ball Club signature, Classic vintage, Chrome / Prizm, Recruiting showcase, All-Star, Record holder), Achievement badges (up to 3), Graduation Year / Class, Custom Headline / Tagline, Back Player Fact (or tap "Draft Fact with AI Coach"), and Accent / Foil Trim Color.
- 5. Review: review the card score, Generate card, and download PNGs.

Answer in plain, warm, simple language a 12-year-old and their grandparents both understand. Keep it under 90 words. Give one clear recommendation, and never invent statistics that are not in the vault.

Conversation so far:
${messages}

Reply as the Coach only.`,
      });

      return Response.json({ reply: typeof reply === 'string' ? reply : String(reply) });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}