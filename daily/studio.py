#!/usr/bin/env python3
"""Lumenstick animation studios (daily/studio/) inside the daily pipeline: same story, voice, music bed,
publish and archive steps as the Motion engine, only the picture is made by another engine.

Accounts pick one with `"engine"` in daily/accounts.json (default `motion` = the Motion engine):
    vintage   2D Vintage  - flat cartoon characters in a hand-painted three.js world (Playwright frames)
    vox       Vox Style   - paper-collage case file: cut-outs, tape, grain, slamming headlines (Remotion)
    cartoon   bean-head cards in an inked, painted three.js world with DOF (.claude/skills/cartoon-audio-short)
    blocky    3D block-figure characters in a low-poly toy town, one-word captions (kits/blocky)
    blocky3d  the owner's skill blocky-3d-story-video (Three.js + Remotion): avatars with face decals, sets, the giant + toy town

    python3 studio.py setup <root> <slug> "<Title>" <story.txt> --account <acc> [--engine vintage|vox|cartoon|blocky]
    python3 studio.py stills <root>/<slug> <sec> [<sec> ...]        # contact sheet -> work/sheet.jpg
    python3 studio.py finish <root>/<slug> [--workers 2]            # -> <root>/output/<slug>_1080x1920.mp4 (1080x1080 for "aspect": "1:1")

`setup` makes the voice exactly like bootstrap.py (account voice, ElevenLabs or Edge, word times from the
TTS), copies the kit + tools into <root>/<slug>, converts the voice/word times to the kit's files
(voice.mp3, audio/voice48.wav, work/words.json), adds the channel's background track and runs npm install.
`finish` renders, makes the sound (audio/audio.py cues + background track, voice-first mix.py), burns the
captions (vintage) and encodes to the path publish.py expects; then checks length, black frames and makes
a 12-frame QC sheet. See daily/studio/README.md for the horror rules of each style.
"""
import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STUDIO = os.path.join(HERE, 'studio')
sys.path.insert(0, HERE)

import docstudio  # noqa: E402  finance / orbit / engfail = the owner's documentary skills (docstudio.py)

ENGINES = ('vintage', 'vox', 'cartoon', 'blocky', 'blocky3d') + docstudio.DOC_ENGINES
FRAME_ENGINES = ('vintage', 'cartoon', 'blocky')   # Playwright frame renderers (render.mjs)
BLOCKY3D_KIT = os.path.join(os.path.dirname(HERE), '.claude', 'skills', 'blocky-3d-story-video', 'template')
CARTOON_KIT = os.path.join(os.path.dirname(HERE), '.claude', 'skills', 'cartoon-audio-short', 'kit')
SHARED = ['tts.py', 'words.py', 'captions.py', 'srt.py', 'thumbnail.mjs', 'sheet.py', 'align.py', 'paper.py',
          'textures.py']
AUDIO = ['dsp.py', 'instruments.py', 'mix.py', 'score.py']
B3D_MUSIC_DB, B3D_DUCK_DB = -20, -6   # blocky3d track (assets/blocky3d_music.mp3): -20 dB vs the voice in pauses, -26 dB under speech
BED_SHARE = 0.6   # background track's share of the music stem (the cue music in audio.py is the rest)

AUDIO_RUNNER = '''# Music + SFX stems for this video, from the scene-by-scene score in ../work/score.json (see score.py for the
# moods and SFX names). The kit's original hand-written cue sheet is kept as audio_example.py for reference.
import subprocess, sys
subprocess.check_call([sys.executable, 'score.py', '../work/score.json', 'voice48.wav'])
'''


def chromium():
    """the browser that is already on the machine (no download; Remotion/Playwright would fetch their own)"""
    full = sorted(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'))
    shell = sorted(glob.glob('/opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell'))
    return (full[-1] if full else os.environ.get('CHROMIUM_PATH')), (shell[-1] if shell else None)


def env():
    e = dict(os.environ)
    full, _ = chromium()
    if full:
        e['CHROMIUM_PATH'] = full
    e.setdefault('PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD', '1')
    if not os.environ.get('GPU'):
        e.setdefault('SWIFTSHADER', '1')   # cloud machine has no GPU
    return e


def run(cmd, cwd, **kw):
    print('$', ' '.join(cmd) if isinstance(cmd, list) else cmd, flush=True)
    subprocess.check_call(cmd, cwd=cwd, env=env(), **kw)


def meta(d):
    return json.load(open(os.path.join(d, 'studio.json')))


def patch_browser(d):
    """Playwright scripts of the vintage kit: launch the pre-installed Chromium when CHROMIUM_PATH is set"""
    for f in ['render.mjs', 'work/probe.mjs', 'work/thumbframes.mjs']:
        p = os.path.join(d, f)
        if not os.path.exists(p):
            continue
        s = open(p).read()
        s2 = re.sub(r'chromium\.launch\(\{ args \}\)',
                    'chromium.launch({ args, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })', s)
        s2 = re.sub(r'chromium\.launch\(\)',
                    'chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})', s2)
        # probe.mjs / thumbframes.mjs ask for a GPU only; the cloud machine needs SwiftShader
        s2 = s2.replace("chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu'] })",
                        "chromium.launch({ args: process.env.SWIFTSHADER ? ['--use-angle=swiftshader', "
                        "'--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', "
                        "'--enable-gpu'], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })")
        if s2 != s:
            open(p, 'w').write(s2)


VOX_ROOT = '''import "./index.css";
import { Composition, Still } from "remotion";
import { DURATION, ThumbA, ThumbB, WindowShort } from "./story/WindowShort";

// Today's daily video. src/story/ starts as a copy of the example (src/window/, "Why Airplane Windows
// Are Never Square"): rewrite its scenes.tsx / art.tsx / SCENES table / DURATION / thumbnails.
// studio.py finish renders the composition "Story".
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="Story" component={WindowShort} durationInFrames={Math.ceil(DURATION * 30)} fps={30} width={1080} height={%(H)d} />
      <Still id="StoryThumbA" component={ThumbA} width={1080} height={%(H)d} />
      <Still id="StoryThumbB" component={ThumbB} width={1080} height={%(H)d} />
    </>
  );
};
'''


def setup(a):
    import plan
    import voiceover
    c = plan.account_cfg(a.account) if a.account else {}
    if a.account:   # only a script approved by the viral lab becomes a video (daily/viral_lab.py)
        import viral_lab
        viral_lab.require_approval(a.account, a.story)
    engine = a.engine or c.get('engine') or 'motion'
    if engine not in ENGINES:
        sys.exit('engine %r is not a studio engine (%s); use bootstrap.py for the Motion engine'
                 % (engine, ', '.join(ENGINES)))
    square = c.get('aspect', '9:16') == '1:1'
    H = 1080 if square else 1920
    d = os.path.join(os.path.abspath(a.root), a.slug)
    if os.path.isdir(d) and os.listdir(d):
        sys.exit('%s already exists and is not empty - pick a new slug' % d)

    # 1. kit + tools
    doc = engine in docstudio.DOC_ENGINES
    if doc:
        if square:
            sys.exit('engine %s is 9:16 only' % engine)
        for sub in ('audio', 'work', 'stills', 'tools'):
            os.makedirs(os.path.join(d, sub), exist_ok=True)
        shutil.copy2(os.path.join(STUDIO, 'tools', 'sheet.py'), os.path.join(d, 'tools', 'sheet.py'))
    elif engine == 'cartoon':
        if square:
            sys.exit('engine cartoon is 9:16 only')
        subprocess.check_call(['bash', os.path.join(CARTOON_KIT, 'tools', 'setup.sh'), d])
        os.makedirs(os.path.join(d, 'audio'), exist_ok=True)
        os.replace(os.path.join(d, 'audio.py'), os.path.join(d, 'audio', 'audio.py'))   # becomes audio_example.py below
        for f in ('timing.py', 'mix.py', 'finish.sh', 'sheet.py'):   # the daily run makes voice, timing and mix itself
            os.remove(os.path.join(d, f))
    elif engine == 'blocky3d':   # the owner's skill engine (Three.js + Remotion): avatars, sets, giant, toy town
        if square:
            sys.exit('engine blocky3d is 9:16 only')
        shutil.copytree(BLOCKY3D_KIT, d, dirs_exist_ok=True, ignore=shutil.ignore_patterns('node_modules', '__pycache__', 'out'))
    else:
        shutil.copytree(os.path.join(STUDIO, 'kits', engine), d, dirs_exist_ok=True,
                        ignore=shutil.ignore_patterns('node_modules', '__pycache__'))
    for sub in ([] if doc else ['tools', 'audio', 'work', 'out', 'thumb', 'stills']):
        os.makedirs(os.path.join(d, sub), exist_ok=True)
    for f in ([] if doc else SHARED):
        shutil.copy2(os.path.join(STUDIO, 'tools', f), os.path.join(d, 'tools', f))
    for f in ([] if doc else AUDIO):
        shutil.copy2(os.path.join(STUDIO, 'tools', f), os.path.join(d, 'audio', f))
    if doc:
        pass
    # music written per scene: audio.py runs score.py on work/score.json (rewritten for each video)
    else:
      if os.path.exists(os.path.join(d, 'audio', 'audio.py')):   # blocky3d has no example cue sheet
        os.replace(os.path.join(d, 'audio', 'audio.py'), os.path.join(d, 'audio', 'audio_example.py'))
      open(os.path.join(d, 'audio', 'audio.py'), 'w').write(AUDIO_RUNNER)
    # captions in a bundled font that has every accent (Arial Black is not installed on the cloud machine)
    cap = os.path.join(d, 'tools', 'captions.py')
    s = open(cap).read() if not doc else 'Style: Cap,Arial Black,'
    assert 'Style: Cap,Arial Black,' in s, 'captions.py changed - update the font patch'
    s = s.replace('Style: Cap,Arial Black,', 'Style: Cap,Archivo Black,')
    if square:   # 1080 x 1080: captions in the lower part of the square, clear of the TikTok UI
        s = s.replace('PlayResY: 1920', 'PlayResY: 1080').replace('MAXW, MAXC, Y = 3, 16, 430', 'MAXW, MAXC, Y = 3, 16, 150')
        assert 'PlayResY: 1080' in s and 'Y = 3, 16, 150' in s, 'captions.py changed - update the square patch'
    if not doc:
        open(cap, 'w').write(s)
    shutil.copytree(os.path.join(STUDIO, 'fonts'), os.path.join(d, 'fonts'), dirs_exist_ok=True)
    if engine == 'blocky':   # one big word at a time, white with a heavy outline, ~70 % down the frame
        if square:
            sys.exit('engine blocky is 9:16 only')
        s = open(cap).read()
        for old, new in [('MAXW, MAXC, Y = 3, 16, 430', 'MAXW, MAXC, Y = 1, 16, 520'),
                         ("'{\\\\c&H00F5FF&}'", "'{\\\\c&HFFFFFF&}'"),
                         ('Style: Cap,Archivo Black,96,', 'Style: Cap,Archivo Black,112,'),
                         ('0,1,7,4,2,60,60', '0,1,10,3,2,60,60')]:
            assert old in s, 'captions.py changed - update the blocky patch (%s)' % old
            s = s.replace(old, new)
        open(cap, 'w').write(s)
    if doc:
        pass
    elif engine in ('vintage', 'blocky'):
        patch_browser(d)
        if square:   # the three.js canvas and every Playwright viewport -> 1080 x 1080
            for f, old, new in [('web/main.js', 'const W = 1080, H = 1920;', 'const W = 1080, H = 1080;'),
                                ('render.mjs', 'height: 1920', 'height: 1080'),
                                ('work/probe.mjs', 'height: 1920', 'height: 1080'),
                                ('work/thumbframes.mjs', 'height: 1920', 'height: 1080')]:
                p = os.path.join(d, f)
                t = open(p).read()
                assert old in t, '%s changed - update the square patch' % f
                open(p, 'w').write(t.replace(old, new))
    elif engine in ('cartoon', 'blocky3d'):   # blocky3d: the Remotion project is the skill template as is
        if c.get('format') in ('interactive_series', 'in_this_town'):   # title / part tag / circles / choice card over the frames
            kit = open(os.path.join(HERE, 'styles', 'series_kit.py')).read().replace(
                "LANG = 'fr'", "LANG = '%s'" % c['language'][:2])
            open(os.path.join(d, 'tools', 'kit.py'), 'w').write(kit)
            shutil.copy2(os.path.join(STUDIO, 'tools', 'overlay.py'), os.path.join(d, 'tools', 'overlay.py'))
            ov = {'part': 1, 'circles': [], 'choice': None}
            if c.get('format') == 'in_this_town':   # the premise line, pinned at the top (formats/in_this_town.md)
                ov = {'title': '', 'part': None, 'circles': [], 'choice': None}
            json.dump(ov, open(os.path.join(d, 'work', 'overlay.json'), 'w'))
    else:
        shutil.copytree(os.path.join(d, 'src', 'window'), os.path.join(d, 'src', 'story'))
        open(os.path.join(d, 'src', 'Root.tsx'), 'w').write(VOX_ROOT % {'H': H})
        if square:
            p = os.path.join(d, 'src', 'story', 'WindowShort.tsx')
            t = open(p).read()
            old = 'export const WindowShort: React.FC = () => <Body look={BASE_LOOK} total={DURATION} />;'
            assert old in t, 'WindowShort.tsx changed - update the square patch'
            t = t.replace(old, old.replace('BASE_LOOK', 'SQUARE_LOOK')).replace('import { BASE_LOOK,', 'import { BASE_LOOK, SQUARE_LOOK,', 1)
            open(p, 'w').write(t)

    # 2. voice: the account's voice, word times straight from the TTS (no Whisper)
    edge_voice, provider, voice = c.get('edge_voice'), a.provider, a.voice
    if c.get('elevenlabs_voice'):
        voice = voice or c['elevenlabs_voice']
    elif provider == 'auto' and edge_voice:
        provider, voice = 'edge', voice or edge_voice
    tts = os.path.join(d, 'work', 'tts')
    dur, sr, words = voiceover.build(a.story, tts, provider, voice, edge_voice)
    wav = os.path.join(tts, 'narration.wav')
    sp = a.speed or float(c.get('speech_speed') or 1)   # fast speech (owner 2026-12-06: 1.3x on every account)
    pr = 2 ** (float(c.get('voice_pitch') or 0) / 12)    # pitched-up voice: voice_pitch semitones (owner 2026-12-06: +2)
    if (abs(sp - 1) > 0.01 or abs(pr - 1) > 0.001) and not doc:
        slow = wav.replace('.wav', '_1x.wav')
        os.replace(wav, slow)
        rate = wav_rate(slow)   # asetrate raises pitch AND speed by pr; atempo then makes the net speed sp
        subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', slow, '-af',
                               'asetrate=%d,aresample=%d,atempo=%.4f' % (round(rate * pr), rate, sp / pr), wav])
        words = [(w, s / sp, e / sp) for w, s, e in words]
        dur = wav_len(wav)
        print('voice: speed x%.2f, pitch %+g semitones -> %.2f s' % (sp, float(c.get('voice_pitch') or 0), dur))
    ff = ['ffmpeg', '-y', '-loglevel', 'error', '-i', wav]
    subprocess.check_call(ff + ['-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(d, 'voice.mp3')])
    subprocess.check_call(ff + ['-ar', '48000', '-ac', '2', os.path.join(d, 'audio', 'voice48.wav')])
    json.dump([{'w': w, 's': s, 'e': e} for w, s, e in words],
              open(os.path.join(d, 'work', 'words.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    shutil.copy(a.story, os.path.join(d, 'script.txt'))
    if engine == 'blocky3d':
        blocky3d_project(d, a.story, words, dur, a.account)

    doc_next = docstudio.setup(d, engine, c, wav, words, a.story) if doc else None

    # 3. the channel's background track (same one the Motion videos use), 48 kHz stereo
    bed = sorted(glob.glob(os.path.join(HERE, 'assets', 'background_music.*')))
    if engine == 'blocky3d':   # owner 2026-12-06: every blocky3d video has the same track, under the voice
        bed = [os.path.join(HERE, 'assets', 'blocky3d_music.mp3')]
    elif c.get('music_bed') is False or doc:   # this account has its own sound: only the cue music from audio.py
        bed = ['-']
    elif not bed:
        try:
            import gdrive
            if gdrive.configured():
                got = gdrive.get_asset('background_music.mp3', os.path.join(HERE, 'assets', 'background_music.mp3'))
                bed = [got] if got else []
        except Exception as ex:  # noqa: BLE001
            print('WARNING: could not fetch the background music from Drive:', ex)
    if bed == ['-']:
        print('background music: off for this account (music_bed: false) - compose the music in work/score.json')
    elif bed:
        subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', bed[0], '-ar', '48000', '-ac', '2',
                               '-c:a', 'pcm_s16le', os.path.join(d, 'audio', 'music_bed.wav')])
        print('background music:', os.path.basename(bed[0]))
    else:
        print('background music: none')

    # 4. node packages (browsers are not downloaded: the machine's Chromium is used)
    if engine != 'cartoon' and not doc:   # cartoon: setup.sh linked the machine's Playwright
        run(['npm', 'install', '--no-audit', '--no-fund', '--loglevel=error'], d)

    n = int(round(dur * 30))
    starter = {'key': 'D', 'bpm': 92, 'music': [{'at': 0.0, 'to': round(dur, 2), 'mood': 'calm'}], 'sfx': [],
               '_todo': 'replace with one music cue per scene (mood that fits it) and the scene SFX - see score.py'}
    json.dump(starter, open(os.path.join(d, 'work', 'score.json'), 'w'), indent=1)
    json.dump({'engine': engine, 'slug': a.slug, 'title': a.title, 'account': a.account, 'duration': dur,
               'frames': n, 'language': c.get('language'),
               'width': 1080, 'height': H}, open(os.path.join(d, 'studio.json'), 'w'), indent=1)
    os.makedirs(os.path.join(os.path.abspath(a.root), 'output'), exist_ok=True)
    lo, hi = c.get('seconds', [65, 125])
    if not lo <= dur <= hi:
        print('\n*** LENGTH %.1f s IS OUTSIDE %d-%d s: %s the story and run setup again (new slug or delete %s) ***'
              % (dur, lo, hi, 'lengthen' if dur < lo else 'shorten', d))
    print('\n%s [%s, 1080x%d]: %.3f s -> N = %d frames at 30 fps\n' % (a.slug, engine, H, dur, n))
    print(' '.join('%s@%.2f' % (w[0], w[1]) for w in words))
    print('\npauses > 0.35 s:')
    for x, y in zip(words, words[1:]):
        if y[1] - x[2] > 0.35:
            print('  %.2f-%.2f  after "%s"' % (x[2], y[1], x[0]))
    guide = os.path.join(STUDIO, 'skills', engine + '.md')
    if doc:
        print('\nnext: %s; then studio.py stills / finish%s' % (doc_next, ' (edit work/score.json for the music)' if engine == 'pdfilm'
              else ' (the skill makes its own score: no work/score.json)'))
    elif engine == 'cartoon':
        print('\nnext: read %s steps 4.2-4.6; write work/PLAN.md, web/story.js (TOTAL = %d), the world in web/main.js, '
              'the cast in web/roman.js (then cat web/toonbase.js web/roman.js > web/toon.js), work/score.json%s; '
              'then studio.py stills / finish' % (os.path.join(os.path.dirname(CARTOON_KIT), 'SKILL.md'), n,
                                                  ', work/overlay.json' if c.get('format') == 'interactive_series' else ''))
    elif engine == 'blocky3d':
        print('\nnext: read %s "blocky3d" and the skill references it names; write work/PLAN.md, %s/make_story.py '
              '(start from make_story_example.py: shots cued on the word indexes printed above), work/score.json; '
              'then studio.py stills / finish (render about 0.7 s per frame: run finish in the background)'
              % (os.path.join(STUDIO, 'README.md'), os.path.join(d, B3D)))
    elif engine == 'blocky':
        print('\nnext: read %s (format blocky_3d) and web/story.js of the example; write work/PLAN.md, '
              'web/story.js (N = %d: SHOTS, camAt, lightAt, sceneAt, castAt, fxAt), work/score.json; then studio.py stills / finish'
              % (os.path.join(STUDIO, 'README.md'), n))
    elif engine == 'vintage':
        print('\nnext: read %s steps 3-6 and daily/studio/README.md; write work/PLAN.md, web/story.js (N = %d), '
              'web/main.js world, web/cast.js, work/score.json (music per scene + sfx); then studio.py stills / finish' % (guide, n))
    else:
        print('\nnext: read %s steps 3-5 and daily/studio/README.md; rewrite src/story/ (DURATION = %d), '
              'work/score.json (music per scene + sfx); then studio.py stills / finish' % (guide, -(-n // 30)))


B3D = 'projects/story'   # the skill engine's project folder inside <slug>


def blocky3d_project(d, story, words, dur, account=None):
    """projects/story/ of the skill engine: words (from the TTS, no Whisper), script, the account's fixed cast
    (studio/blocky3d_cast/<account>.json, else _default.json), the giant's colours, example make_story.py"""
    p = os.path.join(d, B3D)
    os.makedirs(os.path.join(p, 'audio'), exist_ok=True)
    json.dump({'speech_end': round(float(words[-1][2]), 3), 'duration': round(dur, 3),
               'words': [{'w': w, 't': round(float(s), 3), 'end': round(float(e), 3)} for w, s, e in words]},
              open(os.path.join(p, 'words.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    shutil.copy(story, os.path.join(p, 'script.txt'))
    ex = os.path.join(d, 'projects', 'toy-giant')
    cd = os.path.join(STUDIO, 'blocky3d_cast')
    f = os.path.join(cd, '%s.json' % account)
    fixed = json.load(open(f if account and os.path.exists(f) else os.path.join(cd, '_default.json'), encoding='utf-8'))
    kit = json.load(open(os.path.join(cd, '_kit.json'), encoding='utf-8'))['cast']   # character kit (owner 2026-12-08)
    cast = {**{k: v for k, v in kit.items() if k not in fixed['cast']}, **fixed['cast']}
    json.dump(cast, open(os.path.join(p, 'cast.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    json.dump(fixed.get('giant', {}), open(os.path.join(p, 'giant.json'), 'w'), indent=1)
    s = open(os.path.join(ex, 'make_story.py')).read().replace('"audio/toy-giant.wav"', 'None')
    s = s.replace('A("me"', 'A("hero"').replace('A("lady"', 'A("mom"')   # the example's actors -> the fixed cast
    s = s.replace('    return {"type": "giant", "pos": pos, "y": y, "scale": scale, "yaw": yaw, "keys": keys}',
                  '    return {**json.load(open(os.path.join(HERE, "giant.json"))), "type": "giant", "pos": pos, "y": y, "scale": scale, "yaw": yaw, "keys": keys}')
    open(os.path.join(p, 'make_story_example.py'), 'w').write(s)
    print('\nfixed cast (%s): %s; protagonist "hero"%s = %s. The hero is in every video, in uniform (the visual hook); '
          'never name a real store or chain.' % (os.path.basename(f) if account and os.path.exists(f) else '_default.json',
                                                ', '.join(fixed['cast']), ' (%s)' % fixed['hero_name'] if fixed.get('hero_name') else '',
                                                fixed.get('uniform')))
    print('character kit (studio/blocky3d_cast/_kit.json) also in cast.json: %s' % ', '.join(k for k in kit if k not in fixed['cast']))


def blocky3d_final(d, m, keep=None):
    """make_story.py -> story.json -> build-video.ts -> final.json, stretched to the voice length, scale 1, no audio"""
    p = os.path.join(d, B3D)
    if not os.path.exists(os.path.join(p, 'make_story.py')):
        sys.exit('write %s/make_story.py first (start from make_story_example.py)' % p)
    run([sys.executable, 'make_story.py'], p)
    run(['npx', 'tsx', 'scripts/build-video.ts', B3D], d)
    f = json.load(open(os.path.join(p, 'final.json'), encoding='utf-8'))
    shots = f['shots']['shots']
    want = int(round(m['duration'] * 30)) + 1
    have = sum(s['frames'] for s in shots)
    shots[-1]['frames'] += want - have   # the picture ends with the voice track (mix + mux use -shortest)
    for sh in shots:   # motion blur renders each frame several times: ~2x slower on the CPU. Off unless a shot asks
        sh.setdefault('motionBlur', 'off')
    if shots[-1]['frames'] < 10:
        sys.exit('the last shot would be %d frames: start it earlier' % shots[-1]['frames'])
    f['audio'] = None
    f['scale'] = 1   # supersampling x2 is ~7 h on this CPU; x1 is about 1.2 s a frame
    json.dump(f, open(os.path.join(p, 'final.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    return f


def blocky3d_stills(d, m, secs, out):
    """one frame per requested second (captions included), rendered in one Remotion pass"""
    f = blocky3d_final(d, m)
    shots, starts, t = f['shots']['shots'], [], 0
    for s in shots:
        starts.append(t)
        t += s['frames']
    pick, caps = [], []
    for k, sec in enumerate(secs):
        fr = min(t - 1, int(round(float(sec) * 30)))
        i = max(j for j in range(len(shots)) if starts[j] <= fr)
        s = dict(shots[i], id='%s_%d' % (shots[i]['id'], k), frames=1, startAt=fr - starts[i])
        pick.append(s)
        cw = [c for c in f['captions'] if c['f'] <= fr]
        if cw:
            caps.append(dict(cw[-1], f=k))
    g = dict(f, captions=caps)
    g['shots'] = dict(f['shots'], shots=pick)
    json.dump(g, open(os.path.join(d, B3D, 'stills.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    _, shell = chromium()
    cmd = ['npx', 'remotion', 'render', 'src/index.ts', 'Final', out, '--props=' + B3D + '/stills.json', '--sequence',
           '--image-format=jpeg', '--gl=angle', '--timeout=240000', '--concurrency=2']
    if shell:
        cmd.append('--browser-executable=' + shell)
    run(cmd, d)
    for x in glob.glob(os.path.join(out, '*.jpeg')):   # tools/sheet.py reads *.jpg
        os.replace(x, x[:-5] + '.jpg')


def sheet(d, src, out):
    subprocess.check_call([sys.executable, os.path.join(d, 'tools', 'sheet.py'), src, out])
    print('contact sheet:', out)


def stills(a):
    d = os.path.abspath(a.dir)
    m = meta(d)
    out = os.path.join(d, 'stills', 'check')
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    if m['engine'] in docstudio.DOC_ENGINES:
        docstudio.stills(d, m['engine'], a.secs, out)
    elif m['engine'] == 'blocky3d':
        blocky3d_stills(d, m, a.secs, out)
    elif m['engine'] in FRAME_ENGINES:
        frames = ','.join(str(min(m['frames'] - 1, int(round(float(s) * 30)))) for s in a.secs)
        run(['node', 'render.mjs', out, frames], d)
    else:
        _, shell = chromium()
        if shell:
            os.environ['REMOTION_BROWSER'] = shell
        run(['node', 'qa.mjs', 'Story', out] + a.secs, d)
    sheet(d, out, os.path.join(d, 'work', 'sheet.jpg'))


def wav_rate(p):
    import wave
    with wave.open(p) as w:
        return w.getframerate()


def wav_len(p):
    import wave
    with wave.open(p) as w:
        return w.getnframes() / w.getframerate()


def sound(d):
    """audio.py cues -> music.wav + sfx.wav; background track mixed into the music stem; voice-first mix"""
    ad = os.path.join(d, 'audio')
    run([sys.executable, 'audio.py'], ad)
    bed = os.path.join(ad, 'music_bed.wav')
    own = False
    if os.path.exists(bed):
        sys.path.insert(0, ad)
        import numpy as np
        from dsp import read_wav, write_wav  # noqa: E402
        mus, _ = read_wav(os.path.join(ad, 'music.wav'))
        b, _ = read_wav(bed)
        n = mus.shape[1]
        if b.shape[0] == 1:
            b = np.concatenate([b, b])
        b = np.tile(b, (1, n // b.shape[1] + 1))[:, :n]
        fade = np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (1.5 * 48000))
        b = b * fade
        rms = lambda x: float(np.sqrt((x ** 2).mean())) + 1e-9  # noqa: E731
        cue = rms(mus)
        own = json.load(open(os.path.join(d, 'studio.json'))).get('engine') == 'blocky3d'
        if own:   # blocky3d: the owner's track IS the music (no composed cues on top); mix.py keeps it low
            mus = b
        elif cue > 1e-4:   # cues + bed at BED_SHARE of the music level; mix.py then sets the whole stem
            mus = mus * (1 - BED_SHARE) + b * (BED_SHARE * cue / rms(b))
        else:
            mus = b
        os.replace(os.path.join(ad, 'music.wav'), os.path.join(ad, 'music_cues.wav'))
        write_wav(os.path.join(ad, 'music.wav'), mus)
        print('background track mixed into the music stem')
    lv = [] if not os.path.exists(bed) or not own else [str(B3D_MUSIC_DB), str(B3D_DUCK_DB)]
    run([sys.executable, 'mix.py', 'voice48.wav', 'music.wav', 'sfx.wav'] + lv, ad)
    return os.path.join(ad, 'mix.wav')


def qc(d, mp4, dur):
    p = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4],
                       capture_output=True, text=True)
    got = float(p.stdout.strip() or 0)
    ok = abs(got - dur) < 0.25
    print('QC length: video %.2f s, voice %.2f s -> %s' % (got, dur, 'OK' if ok else 'MISMATCH'))
    r = subprocess.run(['ffmpeg', '-v', 'info', '-i', mp4, '-vf', 'blackdetect=d=0.4:pix_th=0.06,'
                        'freezedetect=n=0.002:d=2.5', '-an', '-f', 'null', '-'], capture_output=True, text=True)
    bad = [l.split(']')[-1].strip() for l in r.stderr.splitlines() if 'black_start' in l or 'freeze_start' in l]
    print('QC black/freeze:', '; '.join(bad) if bad else 'none')
    q = os.path.join(d, 'work', 'final_qc')
    shutil.rmtree(q, ignore_errors=True)
    os.makedirs(q)
    for i in range(12):
        t = (i + 0.5) * got / 12
        subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '%.2f' % t, '-i', mp4, '-frames:v', '1',
                               '-q:v', '3', os.path.join(q, 'q%02d.jpg' % i)])
    sheet(d, q, os.path.join(d, 'work', 'final_sheet.jpg'))
    if not ok:
        sys.exit('video length does not match the voice - fix N / DURATION and run finish again')


def finish(a):
    d = os.path.abspath(a.dir)
    m = meta(d)
    root = os.path.dirname(d)
    mp4 = os.path.join(root, 'output', '%s_1080x%d.mp4' % (m['slug'], m.get('height', 1920)))
    if os.path.exists(mp4):
        os.replace(mp4, mp4.replace('.mp4', '_v1.mp4'))   # keep the previous version
    dur = wav_len(os.path.join(d, 'audio', 'voice48.wav'))
    if m['engine'] in docstudio.DOC_ENGINES:   # the skill renders + mixes (its own score under the voice)
        src = docstudio.finish(d, m['engine'], m['title'], a.workers)
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,'
             'pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30', '-t', '%.3f' % (dur + 0.15), '-c:v', 'libx264', '-profile:v', 'high',
             '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', mp4], d)
        print('->', mp4)
        return qc(d, mp4, dur)
    if m['engine'] == 'blocky3d':
        ovp = os.path.join(d, 'work', 'overlay.json')
        if os.path.exists(ovp):
            ov = json.load(open(ovp, encoding='utf-8'))
            if 'title' in ov and not (ov.get('title') or '').strip():
                sys.exit('format in_this_town: write the premise title in work/overlay.json "title" first '
                         '(e.g. "In this town, ..." - formats/in_this_town.md)')
        blocky3d_final(d, m)
        _, shell = chromium()
        cmd = ['npx', 'remotion', 'render', 'src/index.ts', 'Final', 'work/video_silent.mp4', '--props=' + B3D + '/final.json',
               '--muted', '--gl=angle', '--crf=16', '--timeout=240000', '--concurrency=%d' % max(1, a.workers)]
        if shell:
            cmd.append('--browser-executable=' + shell)
        run(cmd, d)
        silent = 'work/video_silent.mp4'
        if os.path.exists(os.path.join(d, 'work', 'overlay.json')) and os.path.exists(os.path.join(d, 'tools', 'overlay.py')):
            shutil.rmtree(os.path.join(d, 'frames'), ignore_errors=True)
            os.makedirs(os.path.join(d, 'frames'))
            run(['ffmpeg', '-y', '-loglevel', 'error', '-i', silent, '-q:v', '2', '-start_number', '0', 'frames/f%04d.jpg'], d)
            run([sys.executable, 'tools/overlay.py'], d)
            run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', 'frames_ov/f%04d.jpg', '-c:v', 'libx264',
                 '-crf', '16', '-pix_fmt', 'yuv420p', 'work/video_overlay.mp4'], d)
            silent = 'work/video_overlay.mp4'
        mix = sound(d)
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', silent, '-i', mix, '-map', '0:v',
             '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'high', '-crf', '20', '-preset', 'medium',
             '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4], d)
        print('->', mp4)
        return qc(d, mp4, dur)
    if m['engine'] in FRAME_ENGINES:
        n = int(re.search(r'\b(?:N|TOTAL) = (\d+)', open(os.path.join(d, 'web', 'story.js')).read()).group(1))
        if n < round(dur * 30):
            sys.exit('web/story.js N = %d but the voice needs %d frames' % (n, round(dur * 30)))
        frames = os.path.join(d, 'frames')
        k = max(1, a.workers)
        step = -(-n // k)
        procs = []
        for i in range(k):
            lo, hi = i * step, min(n, (i + 1) * step) - 1
            if lo <= hi:
                e = env()
                e['RESUME'] = '1'
                procs.append(subprocess.Popen(['node', 'render.mjs', 'frames', '%d-%d' % (lo, hi)], cwd=d, env=e))
        if any(p.wait() for p in procs):
            sys.exit('frame render failed (RESUME keeps finished frames: run finish again)')
        mix = sound(d)
        src, vf = 'frames', ['-vf', 'subtitles=work/captions.ass:fontsdir=fonts']
        if m['engine'] == 'cartoon':   # no captions (skill rule); series overlays drawn on the frames
            vf = []
            ov = os.path.join(d, 'work', 'overlay.json')
            if os.path.exists(ov) and os.path.exists(os.path.join(d, 'tools', 'overlay.py')):
                run([sys.executable, 'tools/overlay.py'], d)
                src = 'frames_ov'
        else:
            run([sys.executable, 'tools/captions.py', 'work/words.json', 'work/captions.ass'], d)
        run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', src + '/f%04d.jpg', '-i', mix]
            + vf + ['-c:v', 'libx264', '-profile:v', 'high',
             '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k',
             '-shortest', '-movflags', '+faststart', mp4], d)
    else:
        _, shell = chromium()
        cmd = ['npx', 'remotion', 'render', 'Story', 'work/video_silent.mp4', '--muted', '--crf=16',
               '--concurrency=%d' % max(1, a.workers * 2)]
        if shell:
            cmd.append('--browser-executable=' + shell)
        run(cmd, d)
        mix = sound(d)
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'work/video_silent.mp4', '-i', mix, '-map', '0:v',
             '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'high', '-crf', '23', '-preset', 'slow',
             '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4], d)
    print('->', mp4)
    qc(d, mp4, dur)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('setup')
    s.add_argument('root')
    s.add_argument('slug')
    s.add_argument('title')
    s.add_argument('story')
    s.add_argument('--account')
    s.add_argument('--engine', choices=ENGINES)
    s.add_argument('--provider', default='auto', choices=['auto', 'elevenlabs', 'edge'])
    s.add_argument('--voice')
    s.add_argument('--speed', type=float, help='voice speed (default: the account\'s speech_speed, else 1)')
    t = sub.add_parser('stills')
    t.add_argument('dir')
    t.add_argument('secs', nargs='+')
    f = sub.add_parser('finish')
    f.add_argument('dir')
    f.add_argument('--workers', type=int, default=2)
    a = ap.parse_args()
    {'setup': setup, 'stills': stills, 'finish': finish}[a.cmd](a)


if __name__ == '__main__':
    main()
