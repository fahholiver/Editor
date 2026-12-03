"""Writes story.json for 'The Building That Got Shorter' (toy-town giant test).
usage: python projects/toy-giant/make_story.py   (run from the studio folder)"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
M = 5.2 / 2.45
ROOF = lambda n: -(n * 3 + 0.4) * M          # shift that puts the roof of an n-floor tower at y = 0
shots = []

def S(id, cue, look, actors, camera, vfx, y=0.0, lit=0.0, shadow=None, sound=None, **kw):
    s = {"id": id, "cue": cue, "set": "toyTown", "setParams": {"y": y, "lit": lit}, "look": look, "actors": actors, "camera": camera, "vfx": vfx,
         "shadow": shadow or {"focus": [0, 0, 0], "extent": 30}, **kw}
    if sound: s["sound"] = sound
    shots.append(s)

def A(ch, x, z, yaw=0, face="worried", faces=(), clips=(), **kw):
    a = {"character": ch, "pos": [x, z], **({} if yaw is None else {"yaw": yaw}), "faces": [{"f": 0, "v": face}] + [{"word": w, "v": v} for w, v in faces], "talk": False}
    if clips: a["clips"] = [{"clip": c, "word": w} for c, w in clips]
    a.update(kw); return a

def cam(p0, t0, p1=None, t1=None, fov=45, shake=None):
    c = {"fov": fov, "keys": [{"u": 0, "pos": p0, "target": t0}, {"u": 1, "pos": p1 or p0, "target": t1 or t0, "ease": "linear"}]}
    if shake: c["shake"] = shake
    return c
lf = lambda w, cue: fr(w) - fr(cue)               # local frame of word w inside the shot that starts on word `cue`
IMPACT = lambda f=0, a=0.9: [{"f0": f, "f1": f + 14, "ampDeg": [a, a], "mode": "alt", "decay": 0.75}]
RUMBLE = lambda f=0, n=40: [{"f0": f, "f1": f + n, "ampDeg": [0.05, 0.4], "mode": "alt", "bursts": 2}]

def giant(pos, keys, y=0.0, scale=5.0, yaw=0):
    return {"type": "giant", "pos": pos, "y": y, "scale": scale, "yaw": yaw, "keys": keys}
def tower(keys, y=0.0, floors=12, lit=0.0, debrisAt=None, debrisFrom=None):
    v = {"type": "tower", "pos": [0, 0], "y": y, "floors": floors, "lit": lit, "keys": keys}
    if debrisAt is not None: v.update(debrisAt=debrisAt, debrisFrom=debrisFrom)
    return v
def plates(y=0.0):
    it = [dict(shape="box", pos=[-3, 1.4, -3], size=[7, 0.3, 4], color="#8a5a3a"), dict(shape="box", pos=[-6, 0.7, -4.5], size=[0.4, 1.4, 0.4], color="#6a4430"),
          dict(shape="box", pos=[0, 0.7, -1.5], size=[0.4, 1.4, 0.4], color="#6a4430")]
    for i, (x, z, c) in enumerate([(-5.5, -3.5, "#e8b83a"), (-3, -2.5, "#d84a3a"), (-0.8, -3.5, "#76b35a"), (-3.5, -4.2, "#f2efe6")]):
        it += [dict(shape="cyl", pos=[x, 1.62, z], size=[0.9, 0.12], color="#f4f1ea"), dict(shape="box", pos=[x, 2.0, z], size=[1.0, 0.6, 0.8], color=c, rotY=i * 25)]
    return {"type": "props", "items": it}

N = 12; R11 = ROOF(11); R12 = ROOF(12)
NIGHT = dict(look="TOY_NIGHT", lit=1.2)

# 1. hook: the giant is already over the tower on frame 0; on "loses" its jaw shuts on the top floor
c = 0; b = lf(8, c)
S("hook", c, **NIGHT, actors=[],
  camera=cam([75, 22, 150], [0, 72, -10], [60, 30, 120], [0, 70, -10], fov=40, shake=IMPACT(b + 3)),
  vfx=[tower([{"f": 0, "floors": 12, "bitten": 0}, {"f": b + 2, "floors": 12, "bitten": 0}, {"f": b + 3, "floors": 11, "bitten": 0, "ease": "snap"}], lit=1.2, debrisAt=b + 3, debrisFrom=[-4, 72, -4]),
       giant([-20, -34], [{"f": 0, "lean": 0.45, "head": [0.25, 0.15, 0], "jaw": 0.9, "armL": [0.7, 0.15], "armR": [0.5, 0.05], "eyes": 1},
                        {"f": b - 6, "lean": 0.62, "head": [0.3, 0.1, 0], "jaw": 1.0, "armL": [0.9, 0.15], "armR": [0.7, 0.05]},
                        {"f": b + 3, "lean": 0.6, "head": [0.3, 0.05, 0], "jaw": 0.0, "armL": [0.9, 0.15], "armR": [0.7, 0.05], "ease": "snap"},
                        {"f": b + 40, "lean": 0.4, "head": [0.35, 0.2, 0.08], "jaw": 0.15, "armL": [0.5, 0.15], "armR": [0.4, 0.05]}])],
  shadow={"focus": [0, 40, -20], "extent": 120}, sound=None)

# 2. the mayor (day, in the plaza in front of the shorter tower)
c = 13
S("mayor", c, "TOY_DAY", [A("mayor", 0, 46, 0, "angryTalk", faces=[(16, "angryFrown")], clips=[("shrugOut", 15)])],
  cam([3, 5.4, 58], [0, 4.8, 46], [2.4, 5.2, 55.5], [0, 4.8, 46]), [tower([{"f": 0, "floors": 11}])], shadow={"focus": [0, 0, 46], "extent": 24})

# 3. mom
c = 18
S("mom", c, "TOY_DAY", [A("lady", -14, 40, 20, "deadpan", faces=[(21, "smug")], clips=[("pointUp", 20)])],
  cam([-16.5, 5.4, 52], [-14, 4.8, 40], [-16, 5.2, 49.5], [-14, 4.8, 40]), [tower([{"f": 0, "floors": 11}])], shadow={"focus": [-14, 0, 40], "extent": 24})

# 4. on the roof at night: the town far below
c = 23
S("roof", c, **NIGHT, y=R11, actors=[A("me", -1, -4, None, "nervous", clips=[("walk", 23)], to=[3, 3])],
  camera=cam([14, 9, 18], [2, 1, 0], [12, 7, 15], [2, 1, 0], fov=50),
  vfx=[tower([{"f": 0, "floors": 11}], y=R11, floors=12, lit=1.2)], shadow={"focus": [0, 0, 0], "extent": 26})

# 5. waiting close-up
c = 29
S("wait", c, **NIGHT, y=R11, actors=[A("me", 3, 3, 15, "worried", faces=[(31, "blank")])],
  camera=cam([4.5, 4.6, 11], [3, 4.6, 3], [4.2, 4.6, 10.2], [3, 4.6, 3]), vfx=[tower([{"f": 0, "floors": 11}], y=R11, floors=12, lit=1.2)])

# 6. "something leaned down out of the clouds": low angle from the roof, the giant comes down into frame
c = 32; L6 = fr(42) - fr(32)
S("lean", c, **NIGHT, y=R11, actors=[A("me", 3, 3, 200, "hollowShock")],
  camera=cam([7, 2.2, 16], [-2, 30, -30], [7, 2.0, 15], [-2, 24, -30], fov=55, shake=RUMBLE(lf(36, c), 50)),
  vfx=[tower([{"f": 0, "floors": 11}], y=R11, floors=12, lit=1.2),
       giant([-6, -50], [{"f": 0, "dy": 70, "lean": 0.2, "head": [0, -0.1, 0], "jaw": 0, "eyes": 0.2},
                         {"f": lf(35, c), "dy": 70, "lean": 0.2, "head": [0, -0.1, 0], "jaw": 0, "eyes": 1},
                         {"f": L6, "dy": 18, "lean": 0.75, "head": [0, 0.2, 0], "jaw": 0.4, "eyes": 1, "armL": [0.8, 0.2], "armR": [0.8, 0.0], "ease": "out"}], y=R11)])

# 7. "and took a bite": over the kid's shoulder, the head comes down on the far corner
c = 42; b = lf(45, c)
S("bite", c, **NIGHT, y=R11, actors=[A("me", 4, 4, 210, "hollowShock")],
  camera=cam([13, 8, 20], [-6, 6, -8], [12, 7.5, 18.5], [-6, 6, -8], fov=55, shake=IMPACT(b + 2, 1.2)),
  vfx=[tower([{"f": 0, "floors": 11, "bitten": 0}, {"f": b + 1, "floors": 11, "bitten": 0}, {"f": b + 2, "floors": 11, "bitten": 1}], y=R11, floors=12, lit=1.2,
             debrisAt=b + 2, debrisFrom=[-5, -1, -5]),
       giant([-8, -50], [{"f": 0, "dy": 18, "lean": 0.75, "head": [0, 0.2, 0], "jaw": 0.4, "armL": [0.8, 0.2], "armR": [0.8, 0.0]},
                         {"f": b - 4, "dy": 14, "lean": 0.95, "head": [0, -0.1, 0], "jaw": 1.0, "armL": [1.0, 0.2], "armR": [1.0, 0.0]},
                         {"f": b + 2, "dy": 12, "lean": 0.95, "head": [0, -0.05, 0], "jaw": 0.0, "ease": "snap", "armL": [1.0, 0.2], "armR": [1.0, 0.0]},
                         {"f": b + 30, "dy": 16, "lean": 0.8, "head": [0, 0.3, 0], "jaw": 0.1, "armL": [0.8, 0.2], "armR": [0.8, 0.0]}], y=R11)],
  sound="hit")

# 8. reaction close-up
c = 46
S("notangry", c, **NIGHT, y=R11, actors=[A("me", 4, 4, 20, "hollowShock", faces=[(48, "worried")])],
  camera=cam([6, 4.7, 11.5], [4, 4.6, 4], [5.6, 4.7, 10.8], [4, 4.6, 4]), vfx=[tower([{"f": 0, "floors": 11, "bitten": 1}], y=R11, floors=12, lit=1.2)])

# 9. "it was hungry": the giant's face from the roof, chewing, eyes soft
c = 49
S("hungry", c, **NIGHT, y=R11, actors=[],
  camera=cam([6, 5, 12], [-8, 16, -12], [5, 5, 10], [-8, 16, -12], fov=50),
  vfx=[tower([{"f": 0, "floors": 11, "bitten": 1}], y=R11, floors=12, lit=1.2),
       giant([-8, -50], [{"f": 0, "dy": 16, "lean": 0.8, "head": [0.1, 0.55, 0.1], "jaw": 0.0, "eyes": 0.45},
                         {"f": 8, "dy": 16, "lean": 0.8, "head": [0.1, 0.55, 0.1], "jaw": 0.35, "eyes": 0.45},
                         {"f": 16, "dy": 16, "lean": 0.8, "head": [0.05, 0.55, 0.05], "jaw": 0.0, "eyes": 0.4},
                         {"f": 24, "dy": 16, "lean": 0.8, "head": [0.0, 0.55, 0.0], "jaw": 0.35, "eyes": 0.45},
                         {"f": 34, "dy": 16, "lean": 0.8, "head": [-0.05, 0.55, -0.08], "jaw": 0.0, "eyes": 0.35}], y=R11)])

# 10. "so now, every night, the whole town...": dusk roof, the table being laid
c = 52
S("table", c, "TOY_DUSK", y=R12, lit=0.6, actors=[A("mayor", -6, 2, 30, "dotSmile"), A("lady", 0, 2, 20, "happyArcs"), A("me", 3, -2, 35, "bigHappy", clips=[("presentPlate", 59)])],
  camera=cam([8, 7, 16], [-2, 2.5, -3], [6.5, 6, 13.5], [-2, 2.5, -3], fov=50), vfx=[tower([{"f": 0, "floors": 12}], y=R12, lit=0.6), plates()],
  shadow={"focus": [-2, 0, -2], "extent": 20})

# 11. "...dinner on the roof": from below, the giant leans over the laid roof at dusk
c = 59
S("dinner", c, "TOY_DUSK", lit=0.6, actors=[],
  camera=cam([-70, 18, 130], [0, 72, -5], [-58, 22, 112], [0, 74, -5], fov=40),
  vfx=[tower([{"f": 0, "floors": 12}], lit=0.6), plates(R12 * -1) | {"items": [dict(i, pos=[i["pos"][0], i["pos"][1] - R12, i["pos"][2]]) for i in plates()["items"]]},
       giant([0, -36], [{"f": 0, "lean": 0.4, "head": [0, -0.3, 0], "jaw": 0.2, "eyes": 1, "armL": [0.5, 0.1], "armR": [0.5, 0.1]},
                        {"f": 40, "lean": 0.58, "head": [-0.1, -0.55, 0], "jaw": 0.8, "eyes": 0.6, "armL": [0.8, 0.1], "armR": [0.8, 0.1]}])],
  shadow={"focus": [0, 40, -20], "extent": 120})

# 12. "and the building grows back": day, the top floor grows on "grows"
c = 65; g0 = lf(68, c)
S("grow", c, "TOY_DAY", actors=[],
  camera=cam([50, 12, 110], [0, 66, 0], [44, 14, 96], [0, 70, 0], fov=40, shake=IMPACT(g0 + 8, 0.4)),
  vfx=[tower([{"f": 0, "floors": 11}, {"f": g0, "floors": 11}, {"f": g0 + 14, "floors": 12, "ease": "linear"}])],
  shadow={"focus": [0, 40, 0], "extent": 90}, sound="whoosh")

# 13. end: the kid on the regrown roof, the giant's eyes far away in the clouds
c = 70
S("end", c, "TOY_DUSK", y=R12, lit=0.6, actors=[A("me", 4, 3, 20, "dotSmile", faces=[(73, "happyArcs")], clips=[("handUpQuick", 72)])],
  camera=cam([7, 4.6, 12.5], [3, 6, 0], [6.4, 4.6, 11], [3, 6.2, 0], fov=48),
  vfx=[tower([{"f": 0, "floors": 12}], y=R12, lit=0.6), giant([-60, -260], [{"f": 0, "dy": 60, "lean": 0.1, "head": [0.3, -0.1, 0], "eyes": 1}], y=R12, scale=5.0, yaw=20)])

story = {"audio": "audio/toy-giant.wav", "width": 1080, "height": 1920, "names": [], "sfx": [], "endHoldFrames": 30, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
