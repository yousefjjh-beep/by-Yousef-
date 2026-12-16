"""
AL-MASJID AL-HARAM - AN EVOLVING SANCTUARY
==========================================

A respectful, schematic, fully procedural reconstruction of the growth of
al-Masjid al-Haram around the Kaaba, animated over 32 seconds in Blender.

Everything is generated in this file: terrain, architecture, materials
(procedural shader nodes only, no image textures), crowds, lights, sky,
labels, camera and animation. No external models or images are used. The
footprints of today's mosque come from OpenStreetMap (embedded below as
plain coordinates; (c) OpenStreetMap contributors, ODbL 1.0) and the
mountains from the public SRTM elevation model (NASA/USGS, via the AWS
Terrain Tiles open dataset; embedded as a compressed height grid); nothing
is downloaded when the script runs.

HOW TO RUN (Blender 4.2 LTS - 5.0; tested with 4.2, 4.5 and 5.0)
-------------------------------------------------------------------------
  Inside Blender: Scripting tab > Open > this file > Run Script.

  Build the scene, save a .blend and render the 32 s MP4:
      blender --background --python masjid_al_haram_evolution.py -- --render

  Only build and save the scene (open the .blend afterwards to inspect it):
      blender --background --python masjid_al_haram_evolution.py -- --save masjid_al_haram.blend

  Open Blender with the scene built (interactive):
      blender --python masjid_al_haram_evolution.py

  Useful options (after the "--"):
      --engine EEVEE|CYCLES   render engine (default EEVEE)
      --output PATH           video path (default ./masjid_al_haram_render/masjid_al_haram.mp4)
      --preview               half resolution, few samples (fast check)
      --frames 1-960          render a frame range
      --stills 3,10,18,30     render PNG stills at these seconds instead of the video

HISTORICAL AND RELIGIOUS CARE
-----------------------------
* No prophet, companion or sacred figure is depicted. The earliest stage is
  told through landscape, an inked plan, and the stone courses of the House.
  Circumambulation in pre-modern stages is suggested by small points of
  light, not by figures. Worshippers appear only in the modern stage, small
  and anonymous, seen from a respectful distance.
* No inscriptions or Arabic calligraphy are drawn. The kiswa band is plain.
* On-screen labels separate Islamic tradition from documented history, and
  say where the forms are approximate.
* The plan is oriented to the Kaaba's walls: the door wall faces +X (about
  62 degrees east of true north), the Hijr Isma'il side faces +Y. The modern
  outline follows OpenStreetMap; the historic enclosures, heights, the split
  of the outline into expansion phases, minaret positions and the clock
  tower massing are restrained approximations, not a survey.

CODE LAYOUT
-----------
  1  Parameters and timeline
  2  Utilities (frames, noise, node helpers, mesh builder)
  3  Lighting-control object and drivers
  4  Materials
  5  Geometry-node groups (reveal, instancing, circumambulation)
  6  Prototypes for instancing
  7  Terrain and parchment plan
  8  The Kaaba and the Mataf
  9  Old Makkah (houses) and the modern city
 10  Historic enclosures and arcades (early, Umayyad, Abbasid, Ottoman)
 11  Saudi expansions and infrastructure
 12  Architectural lighting
 13  Crowds
 14  Sky and sun
 15  Camera and labels
 16  Render settings and entry point
"""

import bpy
import math
import os
import random
import sys
from mathutils import Vector, noise

# =============================================================================
# 1  PARAMETERS AND TIMELINE
# =============================================================================

FPS = 30
DURATION = 32.0                 # seconds
RES_X, RES_Y = 1080, 1350
ENGINE = 'EEVEE'                # 'EEVEE' or 'CYCLES'
EEVEE_SAMPLES = 48
CYCLES_SAMPLES = 96
SEED = 1447

RAMP = 14                       # frames for one element to rise / sink
CROWD_DENSITY = 0.40            # prayer rows, 0..1
MATAF_DENSITY = 0.60            # circumambulation crowd, 0..1
OLD_CITY_SPACING = 14.0         # metres between traditional houses
MODERN_CITY_SPACING = 36.0      # metres between modern blocks
TERRAIN_SIZE = 3600.0
TERRAIN_RES = 220
HAZE = True                     # distance haze in terrain / city materials
LIGHT_SCALE = 1.0               # global multiplier for architectural light
CAM_LENS = 26.0                 # mm, vertical sensor 24 mm
NEVER = 1.0e7                   # "never removed"
EXPOSURE_KEYS = [(0, -0.3), (22.0, -0.3), (27.0, 0.2), (30.0, 0.7), (32, 0.85)]  # (s, EV)

# Era timeline in seconds (adjust here; everything else follows)
T = dict(
    ink_start=0.6, ink_end=4.6,
    kaaba_courses=(1.6, 3.8),
    houses_first=2.6,
    kiswa=(3.8, 4.9),
    tawaf_lights=5.0,
    parchment_fade=(5.6, 6.9),
    umar=(6.5, 7.6),
    uthman_wall=(8.2, 9.0), uthman_cols=(8.8, 10.0),
    zubayr_wall=(10.0, 10.8), zubayr_cols=(10.6, 11.8),
    umayyad_wall=(12.0, 12.8), umayyad_arcade=(12.4, 14.0),
    mansur=(14.8, 15.8),
    mahdi=(16.0, 17.0),
    abbasid_minarets=(16.6, 17.3),
    ottoman_arches=(17.3, 18.5), ottoman_domes=(17.4, 18.7),
    ottoman_minarets=(18.0, 19.0), ottoman_paving=(18.3, 18.9),
    flood=(18.9, 19.8),
    saudi_lamps=(20.2, 20.7), saudi_paving=(20.6, 21.1),
    saudi_ring=(20.6, 22.0), masa=(21.0, 21.8), saudi_minarets=(21.3, 22.3),
    fahd_wing=(22.5, 23.8), fahd_gate=(23.4, 24.6), fahd_domes=(23.6, 24.2),
    fahd_plaza=(23.9, 24.6), fahd_services=(24.2, 24.8),
    abd_wing=(25.1, 26.6), abd_minarets=(26.0, 27.0), abd_plaza=(26.2, 26.8),
    abd_services=(26.4, 27.4), clock=(25.3, 26.9),
    mataf=(26.0, 27.2), carpets=(26.6, 27.8),
    city=(20.8, 27.2),
    mataf_crowd=(25.4, 26.6), prayer_crowd=(25.8, 28.0),
)

# Plan geometry (metres). Lines are the INNER faces of enclosure walls.
KAABA_X, KAABA_Y, KAABA_H = 10.2, 12.0, 13.1      # approximate footprint and height
ROUTE_ANGLES = [12, 78, 138, 192, 252, 318]        # early access routes (degrees)
H_RECT = (-66.0, 62.0, -84.0, 82.0)                # final Abbasid/Ottoman wall lines
H_DEPTH = 13.0
COURT = (H_RECT[0] + H_DEPTH, H_RECT[1] - H_DEPTH, H_RECT[2] + H_DEPTH, H_RECT[3] - H_DEPTH)
SAUDI_IN = (-68.0, 64.0, -86.0, 84.0)              # courtyard opening of the Saudi halls
MATAF_R = 44.0
# Real plan outlines from OpenStreetMap (c) OpenStreetMap contributors, ODbL
# 1.0 (openstreetmap.org/copyright): relation 1472531, "Al-Masjid al-Haram".
# Converted to metres around the Kaaba, simplified to 0.8 m and rotated into
# the plan frame used throughout this file (+X = the Kaaba's door wall, which
# faces about 62 degrees east of north; +Y = the Hijr side). Only footprints:
# heights and internal divisions below are approximations.
OSM_MAIN = [
    (-253.1, 42.5), (-250.1, 17), (-256.6, 8.8), (-256.1, 5.7), (-261.8, 5.6), (-265, 1.6),
    (-261.2, -37.3), (-257.1, -40.5), (-251.8, -39.7), (-251.6, -43.3), (-244.6, -49),
    (-242.3, -75.9), (-202, -109.5), (-165.1, -106.1), (-164.6, -111.2), (-172.3, -111.9),
    (-173.7, -113.9), (-173.1, -122.5), (-170.7, -124.6), (-150.6, -122.9), (-148.6, -120.3),
    (-149.6, -112), (-151.6, -110), (-157.5, -110.5), (-158.1, -105.4), (-127.4, -103.1),
    (-123.7, -104.3), (-123, -110.6), (-92.2, -135.9), (-88.1, -136.1), (-85.1, -134.1),
    (-74.2, -138.9), (-75.3, -142.4), (-38.8, -153.7), (-36.2, -146.9), (-26.4, -145.9),
    (-26.1, -149.2), (23.6, -144.3), (23.1, -139.3), (40.1, -137.9), (43.6, -135.6),
    (45.5, -141.2), (50.3, -143), (55.6, -139), (63.6, -145.5), (74.9, -148.4), (84.4, -148.3),
    (94.8, -142.6), (100.4, -134.6), (106, -120.7), (110.8, -123), (131.3, -69.4),
    (145.9, -75.5), (159.3, -41.5), (144.3, -35.7), (173.2, 37.3), (177.7, 35.3),
    (196.8, 83.4), (210.1, 119.4), (205.2, 121.2), (224.6, 171.6), (239.3, 164.9),
    (252.6, 199.8), (248.3, 201.7), (260.1, 232.3), (252.5, 235.6), (254.2, 239.9),
    (207.3, 258.2), (205.2, 253.8), (197, 257), (184.5, 225.2), (181.4, 226.4), (168.3, 192.8),
    (183.9, 187.6), (163.9, 137.4), (150, 142.8), (137.4, 110.1), (152, 103.8), (148.9, 95),
    (138.1, 99.5), (140.5, 105.9), (89.3, 148.8), (81, 161.3), (20.9, 178.8), (-55.3, 172.1),
    (-111.2, 143.8), (-118, 130.6), (-145.6, 96.8), (-145.1, 91.5), (-148.2, 89),
    (-175.8, 86.6), (-176.3, 91), (-168.7, 93.3), (-170.5, 103.2), (-172.4, 104.9),
    (-192.1, 103.1), (-193.8, 101), (-192.8, 90.8), (-182.7, 90.3), (-182.4, 86),
    (-219.2, 82.8),
]
OSM_COURT = [
    (-66.4, -38.3), (-31.5, -67), (14.2, -62.4), (16.3, -83.2), (47.8, -50.1), (80.7, 34.5),
    (78.3, 64.1), (65.6, 48.8), (30.2, 78.7), (-44.7, 71.4), (-72.6, 36.6),
]
OSM_NORTH_IN = [
    (-268, 292.2), (-260.6, 283.3), (-265.1, 279.8), (-265.8, 272.9), (-261.4, 267.6),
    (-254.6, 266.9), (-251.1, 269.6), (-230.7, 245.3), (-232.8, 243.6), (-218.2, 226.6),
    (-216.3, 228.3), (-178.6, 184.6), (-180.7, 182.9), (-173.5, 174.3), (-166.1, 165.9),
    (-163.9, 167.6), (-143, 143.6), (-138.6, 147.1), (-134.5, 144.9), (-118.8, 158.1),
    (-120.7, 162.8), (-118.3, 164.7), (-81.8, 185.8), (-78, 183.1), (-59.6, 189.6),
    (-59.1, 194.1), (-50.7, 196.8), (-39, 199.2), (-33.9, 199.6), (-33.2, 197.2),
    (-4.3, 200.5), (-3.9, 202.8), (20.3, 201.7), (21.5, 197.7), (41.2, 194.5), (43.9, 198.2),
    (46.7, 197.5), (86.9, 182.7), (86.1, 177.8), (103.7, 167.8), (107.4, 170.9),
    (112.4, 167.9), (128.2, 195.3), (130.4, 194.3), (136, 204.1), (141.2, 213.6),
    (139.1, 214.7), (185.4, 296.9), (191.7, 293.7), (207.2, 318.4), (205.1, 325),
    (199.9, 327.8), (205.5, 337.5), (180.5, 351.5), (170.9, 333.6), (133.2, 349.6),
    (72.6, 369.8), (76.2, 387.8), (50.3, 392.2), (48.4, 378.3), (-3.2, 373.2), (-3.8, 378.9),
    (-9.3, 383.1), (-13.3, 382.8), (-13.8, 386.7), (-64.1, 382.3), (-63.6, 378.1),
    (-67.4, 377.7), (-71.6, 372.3), (-70.9, 366.6), (-121.6, 362), (-126.8, 374.7),
    (-130.2, 373.8), (-151.5, 366.9), (-145.1, 349.1), (-200.4, 317.8), (-199.8, 316.5),
    (-233.6, 295.8), (-246.6, 310.7),
]
OSM_NORTH_OUT = [
    (-404.5, 560.8), (-392, 542.2), (-400.5, 536.5), (-367.6, 492.6), (-401.5, 461.1),
    (-380.7, 436.2), (-385.4, 431.4), (-339.7, 376.7), (-303.3, 405.7), (-312, 416.9),
    (-284.7, 435.6), (-279.7, 429), (-266.4, 437.1), (-286.4, 469.5), (-260.7, 484.7),
    (-240.5, 449.7), (-224.2, 459), (-229, 467.1), (-202, 480), (-196.1, 466.5),
    (-153.5, 481.5), (-160.2, 502.9), (-148, 507.2), (-147.2, 504.4), (-129.7, 509.8),
    (-130.8, 513), (-117.1, 516.5), (-116.5, 513.4), (-92.7, 518.7), (-93.4, 522.1),
    (-81.8, 523.4), (-79.6, 513.3), (-71.9, 514.1), (-77.4, 554.9), (-62.2, 556.4),
    (-58.6, 551.8), (-55.1, 551.7), (-53.6, 545.7), (-44.2, 546.4), (-44.2, 551.9),
    (-40.3, 552.4), (-37.7, 558.3), (-23.4, 559.2), (-19, 518.2), (-11.7, 517.9),
    (-12.2, 528.6), (-0.2, 529), (0.4, 525.8), (17.9, 525.3), (18.4, 529), (36.8, 528.6),
    (38, 525.3), (60.2, 522.2), (58.2, 497.1), (87.7, 491.9), (99.3, 490.5), (102.1, 514.7),
    (140.9, 505.3), (139.1, 498.9), (147.9, 496.4), (158.7, 531.5), (194.4, 519.3),
    (183.8, 483.6), (191.7, 479.8), (194.8, 487.1), (234.8, 468.5), (224.5, 449.4),
    (264.9, 426.3), (278.3, 449.4), (269.6, 453.6), (286.1, 482.3), (304.2, 471.8),
    (335.3, 520.3), (315, 532), (338.2, 574), (279.8, 603.3), (287, 623), (195, 659.4),
    (95.1, 681.4), (5.3, 688.3), (-61.2, 688.3), (-161.4, 668.9), (-264, 641.2),
    (-341.7, 599.6),
]

random.seed(SEED)


def F(sec):
    """Seconds -> frame number (frame 1 is t = 0)."""
    return 1.0 + sec * FPS


def lerp(a, b, t):
    return a + (b - a) * t


def clamp01(x):
    return max(0.0, min(1.0, x))


def in_rect(x, y, r, m=0.0):
    return (r[0] - m) <= x <= (r[1] + m) and (r[2] - m) <= y <= (r[3] + m)


# ---- polygon helpers -------------------------------------------------------

def poly_area(p):
    return 0.5 * sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1]
                     for i in range(len(p)))


def ccw(p):
    """The polygon with counter-clockwise winding."""
    return list(p) if poly_area(p) > 0 else list(reversed(p))


def poly_centroid(p):
    a = poly_area(p)
    cx = cy = 0.0
    for i in range(len(p)):
        x0, y0 = p[i]
        x1, y1 = p[(i + 1) % len(p)]
        k = x0 * y1 - x1 * y0
        cx += (x0 + x1) * k
        cy += (y0 + y1) * k
    return (cx / (6 * a), cy / (6 * a))


def poly_bbox(p, m=0.0):
    xs, ys = [q[0] for q in p], [q[1] for q in p]
    return (min(xs) - m, max(xs) + m, min(ys) - m, max(ys) + m)


def in_poly(x, y, p):
    inside = False
    j = len(p) - 1
    for i in range(len(p)):
        xi, yi = p[i]
        xj, yj = p[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def dist_to_poly(x, y, p):
    best = 1e18
    for i in range(len(p)):
        (x0, y0), (x1, y1) = p[i], p[(i + 1) % len(p)]
        dx, dy = x1 - x0, y1 - y0
        L2 = dx * dx + dy * dy or 1e-9
        t = clamp01(((x - x0) * dx + (y - y0) * dy) / L2)
        best = min(best, math.hypot(x - x0 - t * dx, y - y0 - t * dy))
    return best


def convex_hull(points):
    pts_ = sorted(set(points))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lower, upper = [], []
    for q in pts_:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], q) <= 0:
            lower.pop()
        lower.append(q)
    for q in reversed(pts_):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], q) <= 0:
            upper.pop()
        upper.append(q)
    return lower[:-1] + upper[:-1]


def rect_poly(r):
    x0, x1, y0, y1 = r
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def in_zone(x, y, z, m=0.0):
    """z is a rectangle (x0, x1, y0, y1) or a polygon (list of points)."""
    if len(z) == 4 and not isinstance(z[0], (tuple, list)):
        return in_rect(x, y, z, m)
    b = poly_bbox(z, m)
    if not (b[0] <= x <= b[1] and b[2] <= y <= b[3]):
        return False
    return in_poly(x, y, z) or (m > 0 and dist_to_poly(x, y, z) < m)


def edge_point(p, i, u, out=0.0):
    """Point at fraction u along edge i of a ccw polygon, pushed `out` metres
    outward; also returns the edge direction angle."""
    (x0, y0), (x1, y1) = p[i % len(p)], p[(i + 1) % len(p)]
    L = math.hypot(x1 - x0, y1 - y0) or 1e-9
    dx, dy = (x1 - x0) / L, (y1 - y0) / L
    return (x0 + dx * u * L + dy * out, y0 + dy * u * L - dx * out), math.atan2(dy, dx)


class PolyMask:
    """Fast lookup of which zone a point is in (rasterised on a grid)."""

    def __init__(self, zones, cell=2.0):
        self.cell = cell
        allp = [q for (poly, _) in zones for q in poly]
        self.x0, x1, self.y0, y1 = poly_bbox(allp, 4)
        self.nx = int((x1 - self.x0) / cell) + 1
        self.ny = int((y1 - self.y0) / cell) + 1
        self.grid = [[None] * self.nx for _ in range(self.ny)]
        for (poly, val) in reversed(zones):        # earlier zones win
            for j in range(self.ny):
                y = self.y0 + (j + 0.5) * cell
                xs = []
                for i in range(len(poly)):
                    (xa, ya), (xb, yb) = poly[i], poly[(i + 1) % len(poly)]
                    if (ya > y) != (yb > y):
                        xs.append(xa + (y - ya) * (xb - xa) / (yb - ya))
                xs.sort()
                row = self.grid[j]
                for k in range(0, len(xs) - 1, 2):
                    i0 = max(0, int((xs[k] - self.x0) / cell + 0.5))
                    i1 = min(self.nx, int((xs[k + 1] - self.x0) / cell + 0.5))
                    for i in range(i0, i1):
                        row[i] = val

    def get(self, x, y):
        i, j = int((x - self.x0) / self.cell), int((y - self.y0) / self.cell)
        if 0 <= i < self.nx and 0 <= j < self.ny:
            return self.grid[j][i]
        return None


# ---- parts of the plan, split from the outline (era boundaries approximate) --
M_ = OSM_MAIN
FAHD_POLY = ccw(M_[86:] + M_[:27])                          # western King Fahd wing
MASA_POLY = ccw(M_[47:77] + [(60.0, -115.0)])                # Safa-Marwa gallery
SAUDI1_POLY = ccw(M_[26:48] + [(60.0, -115.0)] + M_[76:87])  # first Saudi building
NORTH_IN = ccw(OSM_NORTH_IN)
NORTH_OUT = ccw(OSM_NORTH_OUT)
NORTH_HULL = ccw(convex_hull(NORTH_IN + NORTH_OUT + M_[81:87]))   # northern plazas
ALL_HARAM = ccw(convex_hull(M_ + NORTH_IN + NORTH_OUT))



def offset_poly(poly, ds):
    """Grow a convex ccw polygon outward, edge i by ds[i] metres."""
    n = len(poly)
    lines = []
    for i in range(n):
        (ax, ay), (bx, by) = poly[i], poly[(i + 1) % n]
        L = math.hypot(bx - ax, by - ay)
        nx, ny = (by - ay) / L, -(bx - ax) / L          # outward normal of a ccw outline
        lines.append(((ax + nx * ds[i], ay + ny * ds[i]), (bx - ax, by - ay)))
    out = []
    for i in range(n):
        (p1, d1), (p2, d2) = lines[i - 1], lines[i]
        den = d1[0] * d2[1] - d1[1] * d2[0]
        t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
        out.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
    return out


# Today's open courtyard (the inner ring of the OSM outline, without two
# survey spikes). Matching the Mataf expansion ground-floor plan, the
# restored Ottoman arcade (about 13 m deep) wraps it on the north, west and
# south; beyond that lie the covered tawaf ring and prayer halls of the
# Mataf expansion (2013-2016), whose inner face is MATAF_HOLE.
COURT_POLY = ccw([(-66.4, -38.3), (-31.5, -67.0), (14.2, -62.4), (47.8, -50.1), (80.7, 34.5),
                  (65.6, 48.8), (30.2, 78.7), (-44.7, 71.4), (-72.6, 36.6)])
PORTICO_DEPTH = 13.0
_PORTICO_SIDE = [True] * len(COURT_POLY)
for _i, _a in enumerate(COURT_POLY):          # no arcade on the east (door) side
    _b = COURT_POLY[(_i + 1) % len(COURT_POLY)]
    if (_a[0] + _b[0]) / 2 > 40:
        _PORTICO_SIDE[_i] = False
MATAF_HOLE = offset_poly(COURT_POLY, [PORTICO_DEPTH + 5.0 if s_ else 8.0 for s_ in _PORTICO_SIDE])
COURT_HULL = ccw(convex_hull([(-68.0, -86.0), (64.0, -86.0), (64.0, 84.0), (-68.0, 84.0)] +
                             offset_poly(COURT_POLY, [PORTICO_DEPTH + 18.0] * len(COURT_POLY))))
PORTICO_EDGES = [(COURT_POLY[i], COURT_POLY[(i + 1) % len(COURT_POLY)])
                 for i in range(len(COURT_POLY)) if _PORTICO_SIDE[i]]

# Abraj al-Bait (clock tower complex, completed 2012), about 400 m south of
# the Kaaba; its axes follow true north (= 28 degrees clockwise in this plan).
CLOCK_C = (-186.0, -351.0)
CLOCK_ROT = math.radians(-28.0)


def clock_xy(u, v):
    c, s = math.cos(CLOCK_ROT), math.sin(CLOCK_ROT)
    return (CLOCK_C[0] + u * c - v * s, CLOCK_C[1] + u * s + v * c)


CLOCK_PODIUM = [clock_xy(u, v) for (u, v) in ((-120, -85), (120, -85), (120, 70), (-120, 70))]
SOUTH_PLAZA = ccw([M_[12], M_[28], M_[33], M_[37], M_[47], (110, -175), clock_xy(120, 70),
                   clock_xy(-120, 70), (-250, -200)])
WEST_PLAZA = ccw([(-335, -165), (-240, -165), (-240, 150), (-335, 150)])

# The thirteen minarets of today, grouped by the gates they mark (positions
# approximate, derived from the outline).
def _minarets():
    p = OSM_MAIN
    out = {}
    out['fahd'] = [edge_point(p, 5, 0.12, 5.0)[0], edge_point(p, 5, 0.88, 5.0)[0]]
    out['wings'] = [poly_centroid(p[14:24]), poly_centroid(p[89:99])]
    out['abdulaziz'] = [edge_point(p, 28, 0.0, 4.0)[0], edge_point(p, 33, 0.0, 4.0)[0]]
    out['fath'] = [edge_point(p, 83, 0.22, 5.0)[0], edge_point(p, 83, 0.78, 5.0)[0]]
    out['safa'] = [edge_point(p, 48, 0.2, 5.0)[0]]
    out['salam'] = [edge_point(p, 80, 0.15, 5.0)[0], edge_point(p, 80, 0.85, 5.0)[0]]
    q = NORTH_OUT
    i = max(range(len(q)), key=lambda k: q[k][1] + q[(k + 1) % len(q)][1])
    out['abdullah'] = [edge_point(q, i, 0.1, 5.0)[0], edge_point(q, i, 0.9, 5.0)[0]]
    return out


MINARETS = _minarets()


# =============================================================================
# 2  UTILITIES
# =============================================================================

def fbm(x, y, octaves=4):
    v, amp, f = 0.0, 0.5, 1.0
    for _ in range(octaves):
        v += amp * noise.noise(Vector((x * f, y * f, 0.37)))
        amp *= 0.5
        f *= 2.03
    return v


def ridged(x, y, octaves=4):
    v, amp, f = 0.0, 0.5, 1.0
    for _ in range(octaves):
        n = 1.0 - abs(noise.noise(Vector((x * f, y * f, 1.71))))
        v += amp * n * n
        amp *= 0.5
        f *= 2.1
    return v


def new_collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def N(nt, kind, loc=(0, 0), **props):
    n = nt.nodes.new(kind)
    n.location = loc
    for k, v in props.items():
        setattr(n, k, v)
    return n


def link(nt, a, b):
    nt.links.new(a, b)


def sock(node, name, kind='inputs', stype=None):
    for s in getattr(node, kind):
        if s.name == name and (stype is None or s.type == stype):
            return s
    raise KeyError(f"{node.bl_idname}: no socket {name} ({stype})")


def set_in(node, name, value):
    try:
        node.inputs[name].default_value = value
    except (KeyError, TypeError, ValueError):
        pass


def feed(nt, socket, value):
    """Connect a socket or set a constant on an input socket."""
    if isinstance(value, (int, float)):
        socket.default_value = value
    elif isinstance(value, tuple):
        socket.default_value = value
    else:
        link(nt, value, socket)


def math_node(nt, op, a, b=None, loc=(0, 0)):
    n = N(nt, 'ShaderNodeMath', loc, operation=op)
    feed(nt, n.inputs[0], a)
    if b is not None:
        feed(nt, n.inputs[1], b)
    return n.outputs[0]


def mix_rgb(nt, fac, a, b, blend='MIX', loc=(0, 0)):
    n = N(nt, 'ShaderNodeMix', loc, data_type='RGBA', blend_type=blend)
    feed(nt, sock(n, 'Factor', stype='VALUE'), fac)
    feed(nt, sock(n, 'A', stype='RGBA'), a)
    feed(nt, sock(n, 'B', stype='RGBA'), b)
    return sock(n, 'Result', 'outputs', 'RGBA')


def iter_fcurves(id_block):
    ad = getattr(id_block, 'animation_data', None)
    if not ad or not ad.action:
        return []
    act = ad.action
    try:
        return list(act.fcurves)
    except AttributeError:
        out = []
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    out.extend(cb.fcurves)
        return out


def key(obj, path, frames_values, index=-1, interp=None):
    """Insert keyframes: frames_values = [(frame, value), ...]."""
    for fr, val in frames_values:
        if index >= 0:
            getattr(obj, path)[index] = val
            obj.keyframe_insert(path, index=index, frame=fr)
        else:
            setattr(obj, path, val)
            obj.keyframe_insert(path, frame=fr)
    if interp:
        for fc in iter_fcurves(obj.id_data if hasattr(obj, 'id_data') else obj):
            for kp in fc.keyframe_points:
                kp.interpolation = interp


def key_socket(socket, frames_values):
    for fr, val in frames_values:
        socket.default_value = val
        socket.keyframe_insert('default_value', frame=fr)


class MB:
    """Mesh builder. Every element carries per-vertex reveal data:
    t_on / t_off (frames) and base (z it grows from)."""

    def __init__(self, name):
        self.name = name
        self.v, self.f, self.fm, self.fs = [], [], [], []
        self.ton, self.toff, self.base = [], [], []
        self.mats = []

    def mi(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def add(self, verts, faces, mat, ton=0.0, toff=NEVER, base=None, smooth=False):
        o = len(self.v)
        self.v.extend(verts)
        m = self.mi(mat)
        for i, fc in enumerate(faces):
            self.f.append(tuple(j + o for j in fc))
            self.fm.append(m)
            self.fs.append(smooth[i] if isinstance(smooth, (list, tuple)) else smooth)
        b = min(v[2] for v in verts) if base is None else base
        n = len(verts)
        self.ton += [ton] * n
        self.toff += [toff] * n
        self.base += [b] * n

    def box(self, cx, cy, z0, sx, sy, sz, mat, ton=0.0, toff=NEVER, base=None, rot=0.0):
        hx, hy = sx * 0.5, sy * 0.5
        c, s = math.cos(rot), math.sin(rot)
        vs = []
        for z in (z0, z0 + sz):
            for (u, v) in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)):
                vs.append((cx + u * c - v * s, cy + u * s + v * c, z))
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self.add(vs, faces, mat, ton, toff, z0 if base is None else base)

    def boxr(self, x0, x1, y0, y1, z0, z1, mat, ton=0.0, toff=NEVER, base=None):
        self.box((x0 + x1) * 0.5, (y0 + y1) * 0.5, z0, abs(x1 - x0), abs(y1 - y0), z1 - z0,
                 mat, ton, toff, base)

    def hexa(self, p, mat, ton=0.0, toff=NEVER, base=None):
        """Eight corner points: bottom ring (ccw), top ring (ccw)."""
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self.add(list(p), faces, mat, ton, toff, base)

    def cyl(self, cx, cy, z0, z1, r0, r1, seg, mat, ton=0.0, toff=NEVER, base=None,
            top=True, smooth=True, rot=0.0):
        vs = []
        for z, r in ((z0, r0), (z1, r1)):
            for i in range(seg):
                a = rot + 2.0 * math.pi * i / seg
                vs.append((cx + r * math.cos(a), cy + r * math.sin(a), z))
        faces = [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)]
        sm = [smooth] * seg
        if top and r1 > 1e-4:
            faces.append(tuple(seg + i for i in range(seg)))
            sm.append(False)
        self.add(vs, faces, mat, ton, toff, z0 if base is None else base, sm)

    def dome(self, cx, cy, z0, r, seg, rings, mat, ton=0.0, toff=NEVER, base=None, hs=1.0):
        vs = []
        for j in range(rings):
            ph = 0.5 * math.pi * j / rings
            rr, z = r * math.cos(ph), z0 + r * math.sin(ph) * hs
            for i in range(seg):
                a = 2.0 * math.pi * i / seg
                vs.append((cx + rr * math.cos(a), cy + rr * math.sin(a), z))
        vs.append((cx, cy, z0 + r * hs))
        apex = len(vs) - 1
        faces = []
        for j in range(rings - 1):
            for i in range(seg):
                a0, a1 = j * seg + i, j * seg + (i + 1) % seg
                faces.append((a0, a1, a1 + seg, a0 + seg))
        for i in range(seg):
            faces.append(((rings - 1) * seg + i, (rings - 1) * seg + (i + 1) % seg, apex))
        self.add(vs, faces, mat, ton, toff, z0 if base is None else base, True)

    def arch_panel(self, cx, cy, rot, span, spring, top, thick, pier, point, mat,
                   ton=0.0, toff=NEVER, base=0.0, segs=8):
        """Spandrel panel with an arched opening between two columns.
        Local u along the span, v through the thickness. point = centre offset
        for a two-centred (pointed) arch; 0 gives a round arch."""
        hw = span * 0.5 - pier * 0.5
        e = point
        R = hw + e
        th_apex = math.acos(max(-1.0, min(1.0, -e / R)))
        left = []
        for i in range(segs + 1):
            th = math.pi + (th_apex - math.pi) * i / segs
            left.append((e + R * math.cos(th), spring + R * math.sin(th)))
        left[-1] = (0.0, left[-1][1])
        right = [(-u, z) for (u, z) in reversed(left[:-1])]
        curve = left + right
        c, s = math.cos(rot), math.sin(rot)

        def P(u, v, z):
            return (cx + u * c - v * s, cy + u * s + v * c, z)
        vs, faces = [], []
        for v in (-thick * 0.5, thick * 0.5):
            for (u, z) in curve:
                vs.append(P(u, v, z))
            for (u, z) in curve:
                vs.append(P(u, v, top))
        n = len(curve)
        F0, T0, F1, T1 = 0, n, 2 * n, 3 * n      # front curve/top, back curve/top
        for i in range(n - 1):
            faces.append((F0 + i, F0 + i + 1, T0 + i + 1, T0 + i))        # front spandrel
            faces.append((F1 + i + 1, F1 + i, T1 + i, T1 + i + 1))        # back spandrel
            faces.append((F1 + i, F1 + i + 1, F0 + i + 1, F0 + i))        # intrados
            faces.append((T0 + i, T0 + i + 1, T1 + i + 1, T1 + i))        # top
        # piers above the springing (both ends)
        o = len(vs)
        hs = span * 0.5
        for sign in (-1, 1):
            u0, u1 = sign * hw, sign * hs
            q = [P(u0, -thick / 2, spring), P(u1, -thick / 2, spring), P(u1, thick / 2, spring),
                 P(u0, thick / 2, spring), P(u0, -thick / 2, top), P(u1, -thick / 2, top),
                 P(u1, thick / 2, top), P(u0, thick / 2, top)]
            k = len(vs)
            vs.extend(q)
            faces += [(k + 0, k + 1, k + 5, k + 4), (k + 2, k + 3, k + 7, k + 6),
                      (k + 0, k + 3, k + 2, k + 1), (k + 4, k + 5, k + 6, k + 7),
                      (k + 1, k + 2, k + 6, k + 5)]
        self.add(vs, faces, mat, ton, toff, base)

    def build(self, coll, reveal=True, ramp=RAMP, location=(0, 0, 0)):
        if not self.v:
            return None
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(MAT[m])
        me.polygons.foreach_set('material_index', self.fm)
        me.polygons.foreach_set('use_smooth', self.fs)
        if reveal:
            for nm, data in (('t_on', self.ton), ('t_off', self.toff), ('base', self.base)):
                a = me.attributes.new(nm, 'FLOAT', 'POINT')
                a.data.foreach_set('value', data)
        me.update()
        ob = bpy.data.objects.new(self.name, me)
        ob.location = location
        coll.objects.link(ob)
        if reveal:
            mod = ob.modifiers.new('Reveal', 'NODES')
            set_gn_inputs(mod, GN['reveal_mesh'], {'Ramp': float(ramp)})
        return ob


MESHES = {}


def mb(key_):
    if key_ not in MESHES:
        MESHES[key_] = MB(key_)
    return MESHES[key_]


# Instance records: (x, y, z, rot, sx, sy, sz, t_on, t_off, (r, g, b))
POINTS = {}


def pts(key_, proto):
    if key_ not in POINTS:
        POINTS[key_] = {'proto': proto, 'recs': [], 'uniform': 0.0}
    return POINTS[key_]['recs']


def rec(x, y, z, rot=0.0, s=(1, 1, 1), ton=0.0, toff=NEVER, col=(1, 1, 1)):
    return (x, y, z, rot, s[0], s[1], s[2], ton, toff, col)


# =============================================================================
# 3  LIGHTING-CONTROL OBJECT AND DRIVERS
# =============================================================================
# One empty carries the dimmer channels of the (discreet) lighting-control
# system. Every emissive material and every architectural light reads its
# channel through a driver, so the whole evening sequence is set by a few
# keyframed values.

CTRL = None
CHANNELS = ['electric', 'arcade', 'interior', 'exterior', 'minaret', 'led', 'city', 'dusk', 'tawaf']


def make_control(coll):
    global CTRL
    CTRL = bpy.data.objects.new('Lighting_Control', None)
    CTRL.empty_display_size = 5
    CTRL.location = (0, 0, -30)
    coll.objects.link(CTRL)
    for ch in CHANNELS:
        CTRL[ch] = 0.0


def drive(owner, path, channel, scale=1.0, offset=0.0, index=-1):
    fc = owner.driver_add(path, index) if index >= 0 else owner.driver_add(path)
    d = fc.driver
    d.type = 'SCRIPTED'
    v = d.variables.new()
    v.name = 'v'
    v.type = 'SINGLE_PROP'
    v.targets[0].id_type = 'OBJECT'
    v.targets[0].id = CTRL
    v.targets[0].data_path = f'["{channel}"]'
    d.expression = f'v*{scale:.5f}+{offset:.5f}' if offset else f'v*{scale:.5f}'
    return fc


def key_channels():
    """Keyframes of the lighting-control channels (seconds, value)."""
    table = {
        'electric': [(0, 0), (20.2, 0), (20.9, 0.55), (24.5, 0.6), (28.0, 1.0)],
        'arcade':   [(0, 0), (20.4, 0), (21.0, 0.25), (24.0, 0.3), (27.6, 1.0)],
        'interior': [(0, 0), (21.5, 0), (23.0, 0.12), (25.0, 0.3), (27.8, 1.0)],
        'exterior': [(0, 0), (24.4, 0), (26.0, 0.35), (28.2, 1.0)],
        'minaret':  [(0, 0), (24.0, 0), (25.8, 0.4), (27.6, 1.0)],
        'led':      [(0, 0), (24.8, 0), (27.2, 1.0)],
        'city':     [(0, 0), (23.5, 0), (26.0, 0.35), (28.6, 1.0)],
        'dusk':     [(0, 0), (20.5, 0), (24.0, 0.3), (27.0, 0.72), (29.6, 1.0)],
        'tawaf':    [(0, 0), (5.0, 0), (5.8, 1.0), (25.0, 1.0), (26.0, 0.0)],
    }
    for ch, kv in table.items():
        for sec, val in kv:
            CTRL[ch] = float(val)
            CTRL.keyframe_insert(f'["{ch}"]', frame=F(sec))


# =============================================================================
# 4  MATERIALS (procedural only)
# =============================================================================

MAT = {}
HAZE_GROUP = None


def new_material(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = N(nt, 'ShaderNodeOutputMaterial', (900, 0))
    MAT[name] = m
    return m, nt, out


T_PLAN_HAZE = 5.0   # seconds the opening plan stays haze-free


def make_haze_group():
    """Shader group: blends a surface toward the sky-haze colour with
    distance (aerial perspective). The haze colour is keyframed once here."""
    global HAZE_GROUP
    ng = bpy.data.node_groups.new('HazeMix', 'ShaderNodeTree')
    ng.interface.new_socket('Shader', in_out='INPUT', socket_type='NodeSocketShader')
    ng.interface.new_socket('Shader', in_out='OUTPUT', socket_type='NodeSocketShader')
    gi = N(ng, 'NodeGroupInput', (-600, 0))
    go = N(ng, 'NodeGroupOutput', (500, 0))
    cam = N(ng, 'ShaderNodeCameraData', (-600, -200))
    d = math_node(ng, 'SUBTRACT', cam.outputs['View Distance'], 380.0)
    d = math_node(ng, 'MAXIMUM', d, 0.0)
    d = math_node(ng, 'MULTIPLY', d, -1.0 / 3200.0)
    d = math_node(ng, 'EXPONENT', d)
    fac = math_node(ng, 'SUBTRACT', 1.0, d)
    fac = math_node(ng, 'MULTIPLY', fac, 0.6)
    # Keep the paper plan of the opening crisp: haze ramps in after it.
    hz = N(ng, 'ShaderNodeValue', (-200, 150))
    hz.name = 'HazeAmount'
    key_socket(hz.outputs[0], [(F(0), 0.12), (F(T_PLAN_HAZE), 0.12), (F(9), 1.0)])
    fac = math_node(ng, 'MULTIPLY', fac, hz.outputs[0])
    rgb = N(ng, 'ShaderNodeRGB', (-200, -300))
    rgb.name = 'HazeColour'
    em = N(ng, 'ShaderNodeEmission', (0, -250))
    link(ng, rgb.outputs[0], em.inputs['Color'])
    mix = N(ng, 'ShaderNodeMixShader', (250, 0))
    link(ng, fac, mix.inputs[0])
    link(ng, gi.outputs[0], mix.inputs[1])
    link(ng, em.outputs[0], mix.inputs[2])
    link(ng, mix.outputs[0], go.inputs[0])
    key_socket(rgb.outputs[0], [
        (F(0), (0.50, 0.40, 0.31, 1)), (F(18), (0.50, 0.38, 0.28, 1)),
        (F(24), (0.36, 0.25, 0.19, 1)), (F(27.5), (0.10, 0.08, 0.10, 1)),
        (F(32), (0.025, 0.03, 0.055, 1))])
    HAZE_GROUP = ng


def finish(nt, out, shader, haze=False):
    if haze and HAZE and HAZE_GROUP:
        g = N(nt, 'ShaderNodeGroup', (700, 0))
        g.node_tree = HAZE_GROUP
        link(nt, shader, g.inputs[0])
        shader = g.outputs[0]
    link(nt, shader, out.inputs['Surface'])


def emission_into(nt, bsdf, color, strength, channel):
    set_in(bsdf, 'Emission Color', (*color, 1.0))
    s = bsdf.inputs['Emission Strength']
    s.default_value = 0.0
    drive(s, 'default_value', channel, strength * LIGHT_SCALE)


# Clay wave: every element appears first as white architectural massing,
# then warms into its real material shortly after it is built (like a
# study model turning into the finished building).
CLAY_COLOUR = (0.86, 0.85, 0.82)
CLAY_HOLD = 16          # frames an element stays white after it starts rising
CLAY_WARM = 26          # frames for the warm wave into the real material
CLAY_GROUP = None


def make_clay_group():
    global CLAY_GROUP
    ng = bpy.data.node_groups.new('ClayWave', 'ShaderNodeTree')
    ng.interface.new_socket('Clay', in_out='OUTPUT', socket_type='NodeSocketFloat')
    go = N(ng, 'NodeGroupOutput', (600, 0))
    ag = N(ng, 'ShaderNodeAttribute', (-600, 100), attribute_type='GEOMETRY', attribute_name='t_on')
    ai = N(ng, 'ShaderNodeAttribute', (-600, -100), attribute_type='INSTANCER', attribute_name='t_on')
    t = math_node(ng, 'MAXIMUM', ag.outputs['Fac'], ai.outputs['Fac'], (-400, 0))
    fr = N(ng, 'ShaderNodeValue', (-400, -250))
    fr.name = 'Frame'
    fc = fr.outputs[0].driver_add('default_value')
    fc.driver.type = 'SCRIPTED'
    fc.driver.expression = 'frame'
    age = math_node(ng, 'SUBTRACT', fr.outputs[0], t, (-200, -100))
    mr = N(ng, 'ShaderNodeMapRange', (100, 0), interpolation_type='SMOOTHSTEP')
    link(ng, age, mr.inputs[0])
    mr.inputs[1].default_value = float(CLAY_HOLD)
    mr.inputs[2].default_value = float(CLAY_HOLD + CLAY_WARM)
    mr.inputs[3].default_value = 1.0
    mr.inputs[4].default_value = 0.0
    link(ng, mr.outputs[0], go.inputs[0])
    CLAY_GROUP = ng


def clay_factor(nt):
    g = N(nt, 'ShaderNodeGroup', (-150, 450))
    g.node_tree = CLAY_GROUP
    return g.outputs[0]


def mat_surface(name, c1, c2=None, rough=0.6, metal=0.0, spec=0.5, nscale=1.0,
                bump=0.0, coord='Object', veins=None, tint=False, emission=None,
                haze=False, sheen=0.0, coat=0.0, detail=6.0, clay=True):
    """General procedural surface: noise-varied colour, roughness and bump,
    optional marble veins, instance tint, driven emission and the clay wave."""
    m, nt, out = new_material(name)
    b = N(nt, 'ShaderNodeBsdfPrincipled', (300, 0))
    set_in(b, 'Roughness', rough)
    set_in(b, 'Metallic', metal)
    set_in(b, 'Specular IOR Level', spec)
    if sheen:
        set_in(b, 'Sheen Weight', sheen)
        set_in(b, 'Sheen Roughness', 0.4)
    if coat:
        set_in(b, 'Coat Weight', coat)
        set_in(b, 'Coat Roughness', 0.15)
    tc = N(nt, 'ShaderNodeTexCoord', (-1200, 0))
    col = (*c1, 1.0)
    if c2 is not None:
        nz = N(nt, 'ShaderNodeTexNoise', (-950, 150))
        set_in(nz, 'Scale', nscale)
        set_in(nz, 'Detail', detail)
        set_in(nz, 'Roughness', 0.62)
        link(nt, tc.outputs[coord], nz.inputs['Vector'])
        cr = N(nt, 'ShaderNodeValToRGB', (-700, 150))
        el = cr.color_ramp.elements
        el[0].position, el[0].color = 0.32, (*c1, 1.0)
        el[1].position, el[1].color = 0.72, (*c2, 1.0)
        link(nt, nz.outputs['Fac'], cr.inputs['Fac'])
        col = cr.outputs['Color']
        rr = N(nt, 'ShaderNodeMapRange', (-700, -150))
        link(nt, nz.outputs['Fac'], rr.inputs[0])
        rr.inputs[3].default_value = max(0.02, rough - 0.12)
        rr.inputs[4].default_value = min(1.0, rough + 0.12)
        link(nt, rr.outputs[0], b.inputs['Roughness'])
        if bump > 0:
            bp = N(nt, 'ShaderNodeBump', (0, -300))
            set_in(bp, 'Strength', bump)
            set_in(bp, 'Distance', 0.04)
            link(nt, nz.outputs['Fac'], bp.inputs['Height'])
            link(nt, bp.outputs['Normal'], b.inputs['Normal'])
    if veins is not None:
        vcol, vscale = veins
        vn = N(nt, 'ShaderNodeTexNoise', (-950, -450))
        set_in(vn, 'Scale', vscale)
        set_in(vn, 'Detail', 8.0)
        set_in(vn, 'Distortion', 4.0)
        link(nt, tc.outputs[coord], vn.inputs['Vector'])
        vr = N(nt, 'ShaderNodeValToRGB', (-700, -450))
        e = vr.color_ramp.elements
        e[0].position, e[0].color = 0.47, (0, 0, 0, 1)
        e[1].position, e[1].color = 0.5, (1, 1, 1, 1)
        e.new(0.53).color = (0, 0, 0, 1)
        link(nt, vn.outputs['Fac'], vr.inputs['Fac'])
        fac = math_node(nt, 'MULTIPLY', vr.outputs['Color'], 0.55, (-450, -450))
        col = mix_rgb(nt, fac, col, (*vcol, 1.0), 'MIX', (-250, -200))
    if tint:
        at = N(nt, 'ShaderNodeAttribute', (-450, 350), attribute_type='INSTANCER', attribute_name='col')
        col = mix_rgb(nt, 1.0, col, at.outputs['Color'], 'MULTIPLY', (-150, 250))
    if clay:
        col = mix_rgb(nt, clay_factor(nt), col, (*CLAY_COLOUR, 1.0), 'MIX', (0, 250))
    if isinstance(col, tuple):
        set_in(b, 'Base Color', col)
    else:
        link(nt, col, b.inputs['Base Color'])
    if emission:
        emission_into(nt, b, *emission)
    finish(nt, out, b.outputs[0], haze)
    return m


def mat_emit(name, color, strength, channel, base=(0.05, 0.05, 0.05)):
    """Fixture glass: dark by day, glowing by its dimmer channel at night."""
    m, nt, out = new_material(name)
    b = N(nt, 'ShaderNodeBsdfPrincipled', (300, 0))
    set_in(b, 'Base Color', (*base, 1))
    set_in(b, 'Roughness', 0.35)
    emission_into(nt, b, color, strength, channel)
    finish(nt, out, b.outputs[0])
    return m


def mat_fade(name, color, strength, alpha=1.0, emissive=True, start_visible=True):
    """Flat emissive material with a keyframable fade value (labels)."""
    m, nt, out = new_material(name)
    if emissive:
        sh = N(nt, 'ShaderNodeEmission', (200, 100))
        set_in(sh, 'Color', (*color, 1))
        set_in(sh, 'Strength', strength)
    else:
        sh = N(nt, 'ShaderNodeBsdfPrincipled', (200, 100))
        set_in(sh, 'Base Color', (*color, 1))
    tr = N(nt, 'ShaderNodeBsdfTransparent', (200, -100))
    val = N(nt, 'ShaderNodeValue', (0, 300))
    val.name = 'Fade'
    val.outputs[0].default_value = 1.0 if start_visible else 0.0
    f = math_node(nt, 'MULTIPLY', val.outputs[0], alpha, (200, 300))
    mx = N(nt, 'ShaderNodeMixShader', (500, 0))
    link(nt, f, mx.inputs[0])
    link(nt, tr.outputs[0], mx.inputs[1])
    link(nt, sh.outputs[0], mx.inputs[2])
    link(nt, mx.outputs[0], out.inputs['Surface'])
    set_blend(m)
    return m


def set_blend(m):
    for attr, val in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
        try:
            setattr(m, attr, val)
        except (AttributeError, TypeError):
            pass
    try:
        m.use_transparency_overlap = False
    except AttributeError:
        pass


def mat_parchment():
    m, nt, out = new_material('parchment')
    tc = N(nt, 'ShaderNodeTexCoord', (-1300, 0))
    nz = N(nt, 'ShaderNodeTexNoise', (-1000, 200))
    set_in(nz, 'Scale', 0.14)
    set_in(nz, 'Detail', 8)
    link(nt, tc.outputs['Object'], nz.inputs['Vector'])
    fib = N(nt, 'ShaderNodeTexWave', (-1000, -100))
    set_in(fib, 'Scale', 0.6)
    set_in(fib, 'Distortion', 9.0)
    set_in(fib, 'Detail', 6)
    link(nt, tc.outputs['Object'], fib.inputs['Vector'])
    cr = N(nt, 'ShaderNodeValToRGB', (-700, 200))
    e = cr.color_ramp.elements
    e[0].position, e[0].color = 0.2, (0.66, 0.57, 0.42, 1)
    e[1].position, e[1].color = 0.8, (0.76, 0.68, 0.53, 1)
    link(nt, nz.outputs['Fac'], cr.inputs['Fac'])
    ff = math_node(nt, 'MULTIPLY', fib.outputs['Fac'], 0.08, (-700, -100))
    col = mix_rgb(nt, ff, cr.outputs['Color'], (0.62, 0.52, 0.37, 1), 'MIX', (-450, 100))
    # radial vignette and soft edge (disc of radius ~175 m)
    vl = N(nt, 'ShaderNodeVectorMath', (-1000, -400), operation='LENGTH')
    link(nt, tc.outputs['Object'], vl.inputs[0])
    edge = N(nt, 'ShaderNodeMapRange', (-700, -400), interpolation_type='SMOOTHSTEP')
    link(nt, vl.outputs['Value'], edge.inputs[0])
    edge.inputs[1].default_value = 105.0
    edge.inputs[2].default_value = 172.0
    edge.inputs[3].default_value = 1.0
    edge.inputs[4].default_value = 0.0
    burn = math_node(nt, 'SUBTRACT', 1.0, edge.outputs[0], (-450, -350))
    burn = math_node(nt, 'MULTIPLY', burn, 0.5, (-300, -350))
    col = mix_rgb(nt, burn, col, (0.35, 0.24, 0.14, 1), 'MIX', (-150, 0))
    b = N(nt, 'ShaderNodeBsdfPrincipled', (150, 0))
    set_in(b, 'Roughness', 0.9)
    set_in(b, 'Specular IOR Level', 0.2)
    link(nt, col, b.inputs['Base Color'])
    tr = N(nt, 'ShaderNodeBsdfTransparent', (150, -250))
    val = N(nt, 'ShaderNodeValue', (-300, -600))
    val.name = 'Fade'
    val.outputs[0].default_value = 1.0
    a = math_node(nt, 'MULTIPLY', edge.outputs[0], val.outputs[0], (0, -500))
    a = math_node(nt, 'MULTIPLY', a, 0.93, (150, -500))
    mx = N(nt, 'ShaderNodeMixShader', (500, 0))
    link(nt, a, mx.inputs[0])
    link(nt, tr.outputs[0], mx.inputs[1])
    link(nt, b.outputs[0], mx.inputs[2])
    link(nt, mx.outputs[0], out.inputs['Surface'])
    set_blend(m)
    key_socket(val.outputs[0], [(F(T['parchment_fade'][0]), 1.0), (F(T['parchment_fade'][1]), 0.0)])
    return m


def mat_ink(name, color, t_fade):
    m = mat_fade(name, color, 1.0, alpha=1.0, emissive=False)
    v = m.node_tree.nodes['Fade'].outputs[0]
    key_socket(v, [(F(t_fade[0]), 1.0), (F(t_fade[1]), 0.0)])
    return m


def mat_terrain():
    m, nt, out = new_material('terrain')
    tc = N(nt, 'ShaderNodeTexCoord', (-1400, 0))
    geo = N(nt, 'ShaderNodeNewGeometry', (-1400, -300))
    nz = N(nt, 'ShaderNodeTexNoise', (-1100, 250))
    set_in(nz, 'Scale', 0.02)
    set_in(nz, 'Detail', 10)
    link(nt, tc.outputs['Object'], nz.inputs['Vector'])
    sand = N(nt, 'ShaderNodeValToRGB', (-850, 300))
    e = sand.color_ramp.elements
    e[0].position, e[0].color = 0.2, (0.40, 0.30, 0.20, 1)
    e[1].position, e[1].color = 0.8, (0.47, 0.36, 0.24, 1)
    link(nt, nz.outputs['Fac'], sand.inputs['Fac'])
    rk = N(nt, 'ShaderNodeTexNoise', (-1100, -50))
    set_in(rk, 'Scale', 0.05)
    set_in(rk, 'Detail', 12)
    set_in(rk, 'Distortion', 0.6)
    link(nt, tc.outputs['Object'], rk.inputs['Vector'])
    rock = N(nt, 'ShaderNodeValToRGB', (-850, 0))
    e = rock.color_ramp.elements
    e[0].position, e[0].color = 0.35, (0.09, 0.075, 0.065, 1)
    e[1].position, e[1].color = 0.7, (0.27, 0.21, 0.17, 1)
    link(nt, rk.outputs['Fac'], rock.inputs['Fac'])
    sep = N(nt, 'ShaderNodeSeparateXYZ', (-1100, -350))
    link(nt, geo.outputs['Position'], sep.inputs[0])
    hz = N(nt, 'ShaderNodeMapRange', (-850, -300), interpolation_type='SMOOTHSTEP')
    link(nt, sep.outputs['Z'], hz.inputs[0])
    hz.inputs[1].default_value = 3.0
    hz.inputs[2].default_value = 40.0
    nn = math_node(nt, 'MULTIPLY', rk.outputs['Fac'], 0.35, (-850, -500))
    fac = math_node(nt, 'ADD', hz.outputs[0], nn, (-650, -350))
    fac = math_node(nt, 'SUBTRACT', fac, 0.17, (-500, -350))
    fac = math_node(nt, 'MAXIMUM', fac, 0.0, (-380, -350))
    fac = math_node(nt, 'MINIMUM', fac, 1.0, (-260, -350))
    col = mix_rgb(nt, fac, sand.outputs['Color'], rock.outputs['Color'], 'MIX', (-400, 100))
    b = N(nt, 'ShaderNodeBsdfPrincipled', (200, 0))
    set_in(b, 'Roughness', 0.92)
    set_in(b, 'Specular IOR Level', 0.25)
    link(nt, col, b.inputs['Base Color'])
    bp = N(nt, 'ShaderNodeBump', (0, -300))
    set_in(bp, 'Strength', 0.35)
    link(nt, rk.outputs['Fac'], bp.inputs['Height'])
    link(nt, bp.outputs['Normal'], b.inputs['Normal'])
    finish(nt, out, b.outputs[0], haze=True)
    return m


def mat_kiswa():
    """Black cloth with a plain gold band at about two-thirds height.
    Deliberately without inscriptions: only a faint woven texture."""
    m, nt, out = new_material('kiswa')
    tc = N(nt, 'ShaderNodeTexCoord', (-1200, 0))
    sep = N(nt, 'ShaderNodeSeparateXYZ', (-950, 0))
    link(nt, tc.outputs['Object'], sep.inputs[0])
    # object z runs from -12.85 (hem) to 0 (top edge); band at z = 8.6..9.6 m
    lo = math_node(nt, 'GREATER_THAN', sep.outputs['Z'], 8.6 - 13.15, (-700, 100))
    hi = math_node(nt, 'LESS_THAN', sep.outputs['Z'], 9.6 - 13.15, (-700, -50))
    band = math_node(nt, 'MULTIPLY', lo, hi, (-500, 0))
    weave = N(nt, 'ShaderNodeTexWave', (-950, -300))
    set_in(weave, 'Scale', 3.0)
    set_in(weave, 'Distortion', 0.0)
    weave.wave_type = 'BANDS'
    link(nt, tc.outputs['Object'], weave.inputs['Vector'])
    black = N(nt, 'ShaderNodeBsdfPrincipled', (-200, 200))
    set_in(black, 'Base Color', (0.010, 0.010, 0.011, 1))
    set_in(black, 'Roughness', 0.78)
    set_in(black, 'Sheen Weight', 0.55)
    set_in(black, 'Sheen Tint', (0.25, 0.25, 0.25, 1))
    set_in(black, 'Specular IOR Level', 0.25)
    bp = N(nt, 'ShaderNodeBump', (-450, -300))
    set_in(bp, 'Strength', 0.08)
    link(nt, weave.outputs['Fac'], bp.inputs['Height'])
    link(nt, bp.outputs['Normal'], black.inputs['Normal'])
    gold = N(nt, 'ShaderNodeBsdfPrincipled', (-200, -200))
    set_in(gold, 'Base Color', (0.80, 0.58, 0.26, 1))
    set_in(gold, 'Metallic', 1.0)
    set_in(gold, 'Roughness', 0.38)
    mx = N(nt, 'ShaderNodeMixShader', (200, 0))
    link(nt, band, mx.inputs[0])
    link(nt, black.outputs[0], mx.inputs[1])
    link(nt, gold.outputs[0], mx.inputs[2])
    link(nt, mx.outputs[0], out.inputs['Surface'])
    return m


def mat_city(name, c1, c2, glass=(0.05, 0.06, 0.07), floor_h=3.6, bay=3.2):
    """Facade with a procedural window grid (world-space brick pattern):
    dark glass by day, a random share of windows lit by the 'city' channel."""
    m, nt, out = new_material(name)
    geo = N(nt, 'ShaderNodeNewGeometry', (-1400, 0))
    sep = N(nt, 'ShaderNodeSeparateXYZ', (-1200, 0))
    link(nt, geo.outputs['Position'], sep.inputs[0])
    uu = math_node(nt, 'ADD', sep.outputs['X'], sep.outputs['Y'], (-1000, 100))
    cmb = N(nt, 'ShaderNodeCombineXYZ', (-850, 0))
    link(nt, uu, cmb.inputs['X'])
    link(nt, sep.outputs['Z'], cmb.inputs['Y'])
    br = N(nt, 'ShaderNodeTexBrick', (-650, 0))
    link(nt, cmb.outputs[0], br.inputs['Vector'])
    set_in(br, 'Scale', 1.0)
    set_in(br, 'Mortar Size', 1.15)
    set_in(br, 'Mortar Smooth', 0.05)
    set_in(br, 'Bias', 0.0)
    set_in(br, 'Brick Width', bay)
    set_in(br, 'Row Height', floor_h)
    br.offset = 0.0
    set_in(br, 'Color1', (0, 0, 0, 1))
    set_in(br, 'Color2', (1, 1, 1, 1))
    nrm = N(nt, 'ShaderNodeSeparateXYZ', (-650, -300))
    link(nt, geo.outputs['Normal'], nrm.inputs[0])
    vert = math_node(nt, 'ABSOLUTE', nrm.outputs['Z'], None, (-450, -300))
    vert = math_node(nt, 'LESS_THAN', vert, 0.5, (-300, -300))
    win = math_node(nt, 'SUBTRACT', 1.0, br.outputs['Fac'], (-400, 0))
    win = math_node(nt, 'MULTIPLY', win, vert, (-250, 0))
    nz = N(nt, 'ShaderNodeTexNoise', (-650, 300))
    set_in(nz, 'Scale', 0.05)
    link(nt, geo.outputs['Position'], nz.inputs['Vector'])
    cr = N(nt, 'ShaderNodeValToRGB', (-450, 300))
    e = cr.color_ramp.elements
    e[0].color, e[1].color = (*c1, 1), (*c2, 1)
    link(nt, nz.outputs['Fac'], cr.inputs['Fac'])
    at = N(nt, 'ShaderNodeAttribute', (-450, 500), attribute_type='INSTANCER', attribute_name='col')
    wall = mix_rgb(nt, 1.0, cr.outputs['Color'], at.outputs['Color'], 'MULTIPLY', (-250, 350))
    col = mix_rgb(nt, win, wall, (*glass, 1), 'MIX', (-50, 200))
    col = mix_rgb(nt, clay_factor(nt), col, (*CLAY_COLOUR, 1.0), 'MIX', (100, 200))
    b = N(nt, 'ShaderNodeBsdfPrincipled', (300, 0))
    link(nt, col, b.inputs['Base Color'])
    rough = math_node(nt, 'MULTIPLY', win, -0.6, (-50, -100))
    rough = math_node(nt, 'ADD', rough, 0.78, (100, -100))
    link(nt, rough, b.inputs['Roughness'])
    lit = math_node(nt, 'GREATER_THAN', br.outputs['Color'], 0.7, (-400, -150))
    em = math_node(nt, 'MULTIPLY', win, lit, (-200, -150))
    set_in(b, 'Emission Color', (1.0, 0.66, 0.36, 1))
    emv = N(nt, 'ShaderNodeValue', (-200, -350))
    drive(emv.outputs[0], 'default_value', 'city', 1.1 * LIGHT_SCALE)
    ems = math_node(nt, 'MULTIPLY', em, emv.outputs[0], (0, -250))
    link(nt, ems, b.inputs['Emission Strength'])
    finish(nt, out, b.outputs[0], haze=True)
    return m


def mat_interior():
    """Deep interiors seen through arches: shaded warm stone by day, softly
    lit by the 'interior' channel (chandeliers and lamps implied)."""
    m, nt, out = new_material('interior_glow')
    tc = N(nt, 'ShaderNodeTexCoord', (-900, 0))
    vor = N(nt, 'ShaderNodeTexVoronoi', (-650, 0))
    set_in(vor, 'Scale', 0.18)
    link(nt, tc.outputs['Object'], vor.inputs['Vector'])
    ramp = N(nt, 'ShaderNodeValToRGB', (-400, 0))
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.0, (1.0, 0.74, 0.46, 1)
    e[1].position, e[1].color = 0.6, (0.62, 0.40, 0.22, 1)
    link(nt, vor.outputs['Distance'], ramp.inputs['Fac'])
    b = N(nt, 'ShaderNodeBsdfPrincipled', (200, 0))
    set_in(b, 'Base Color', (0.12, 0.10, 0.085, 1))
    set_in(b, 'Roughness', 0.8)
    link(nt, ramp.outputs['Color'], b.inputs['Emission Color'])
    s = b.inputs['Emission Strength']
    drive(s, 'default_value', 'interior', 1.3 * LIGHT_SCALE)
    finish(nt, out, b.outputs[0])
    return m


def mat_water():
    m, nt, out = new_material('flood_water')
    b = N(nt, 'ShaderNodeBsdfPrincipled', (200, 0))
    set_in(b, 'Base Color', (0.20, 0.15, 0.10, 1))
    set_in(b, 'Roughness', 0.06)
    set_in(b, 'Specular IOR Level', 0.6)
    tc = N(nt, 'ShaderNodeTexCoord', (-600, -200))
    nz = N(nt, 'ShaderNodeTexNoise', (-400, -200))
    set_in(nz, 'Scale', 0.3)
    link(nt, tc.outputs['Object'], nz.inputs['Vector'])
    bp = N(nt, 'ShaderNodeBump', (0, -200))
    set_in(bp, 'Strength', 0.08)
    link(nt, nz.outputs['Fac'], bp.inputs['Height'])
    link(nt, bp.outputs['Normal'], b.inputs['Normal'])
    finish(nt, out, b.outputs[0])
    return m


def build_materials():
    make_haze_group()
    make_clay_group()
    mat_parchment()
    mat_ink('ink', (0.10, 0.06, 0.035), T['parchment_fade'])
    mat_ink('ink_light', (0.36, 0.17, 0.10), (T['parchment_fade'][0] - 0.3, T['parchment_fade'][1] - 0.2))
    mat_terrain()
    mat_kiswa()
    mat_interior()
    mat_water()
    S = mat_surface
    S('kaaba_stone', (0.13, 0.12, 0.115), (0.27, 0.25, 0.23), rough=0.7, nscale=1.6, bump=0.25)
    S('gold', (0.78, 0.56, 0.25), (0.86, 0.66, 0.33), rough=0.3, metal=1.0, nscale=4.0)
    S('marble_white', (0.80, 0.79, 0.76), (0.92, 0.91, 0.88), rough=0.32, nscale=0.8,
      veins=((0.55, 0.55, 0.56), 0.6), coat=0.2)
    S('marble_floor', (0.83, 0.82, 0.80), (0.93, 0.93, 0.91), rough=0.28, nscale=0.25,
      veins=((0.62, 0.62, 0.63), 0.18), coat=0.25)
    S('mudbrick', (0.47, 0.36, 0.25), (0.60, 0.48, 0.34), rough=0.9, nscale=1.2, bump=0.4)
    S('timber', (0.24, 0.15, 0.08), (0.36, 0.23, 0.12), rough=0.7, nscale=3.0, bump=0.2)
    S('timber_dark', (0.17, 0.11, 0.06), (0.27, 0.17, 0.09), rough=0.65, nscale=2.0)
    S('palm_roof', (0.36, 0.30, 0.18), (0.48, 0.40, 0.25), rough=0.95, nscale=2.5, bump=0.5)
    S('stone_warm', (0.58, 0.48, 0.36), (0.70, 0.60, 0.47), rough=0.8, nscale=1.0, bump=0.3)
    S('stone_ablaq', (0.62, 0.53, 0.42), (0.40, 0.30, 0.22), rough=0.7, nscale=0.6, bump=0.2)
    S('stone_abbasid', (0.66, 0.58, 0.47), (0.76, 0.68, 0.56), rough=0.75, nscale=0.9, bump=0.25)
    S('stone_ottoman', (0.70, 0.64, 0.55), (0.80, 0.75, 0.66), rough=0.7, nscale=0.9, bump=0.2)
    S('plaster_white', (0.82, 0.80, 0.75), (0.90, 0.88, 0.84), rough=0.75, nscale=2.0, bump=0.1)
    S('saudi_stone', (0.66, 0.64, 0.61), (0.78, 0.77, 0.74), rough=0.45, nscale=0.5,
      veins=((0.5, 0.5, 0.5), 0.3), haze=True)
    S('modern_marble', (0.80, 0.77, 0.71), (0.90, 0.88, 0.83), rough=0.35, nscale=0.4,
      veins=((0.62, 0.6, 0.57), 0.25), coat=0.15, haze=True)
    S('concrete', (0.48, 0.47, 0.45), (0.58, 0.57, 0.55), rough=0.85, nscale=1.5, bump=0.15, haze=True)
    S('asphalt', (0.07, 0.07, 0.075), (0.11, 0.11, 0.115), rough=0.85, nscale=3.0, haze=True)
    S('metal_gray', (0.42, 0.43, 0.45), (0.55, 0.56, 0.58), rough=0.35, metal=0.8, nscale=2.0, haze=True)
    S('glass_dark', (0.03, 0.04, 0.05), None, rough=0.08, spec=0.8, haze=True)
    S('canopy', (0.88, 0.87, 0.84), None, rough=0.6, haze=True)
    S('tunnel_dark', (0.01, 0.01, 0.012), None, rough=0.9, clay=False,
      emission=((1.0, 0.8, 0.55), 1.2, 'exterior'))
    S('house', (0.42, 0.32, 0.22), (0.55, 0.43, 0.30), rough=0.9, nscale=0.8, bump=0.2, tint=True, haze=True)
    S('dome_bronze', (0.26, 0.15, 0.09), (0.38, 0.23, 0.14), rough=0.4, metal=0.5, nscale=2.0, haze=True)
    S('carpet', (0.025, 0.13, 0.07), (0.05, 0.21, 0.11), rough=0.95, nscale=8.0, haze=True)
    S('figure', (0.85, 0.84, 0.80), None, rough=0.8, tint=True, sheen=0.3, clay=False)
    mat_city('city', (0.70, 0.64, 0.55), (0.82, 0.78, 0.70))
    mat_city('city_tower', (0.62, 0.62, 0.62), (0.78, 0.78, 0.76), glass=(0.06, 0.08, 0.1), floor_h=4.0)
    mat_city('clock_stone', (0.72, 0.64, 0.50), (0.84, 0.77, 0.63), glass=(0.12, 0.13, 0.12), floor_h=4.4,
             bay=4.0)
    mat_emit('lamp_warm', (1.0, 0.70, 0.40), 26.0, 'arcade', base=(0.55, 0.45, 0.3))
    mat_emit('lamp_electric', (1.0, 0.80, 0.55), 22.0, 'electric', base=(0.7, 0.68, 0.62))
    mat_emit('lamp_plaza', (1.0, 0.82, 0.60), 30.0, 'exterior', base=(0.75, 0.74, 0.70))
    mat_emit('led_strip', (1.0, 0.86, 0.68), 14.0, 'led', base=(0.6, 0.6, 0.6))
    mat_emit('minaret_light', (1.0, 0.88, 0.70), 22.0, 'minaret', base=(0.75, 0.73, 0.68))
    mat_emit('column_fixture', (1.0, 0.80, 0.55), 18.0, 'arcade', base=(0.5, 0.48, 0.45))
    mat_emit('clock_face', (0.92, 0.96, 1.0), 5.0, 'city', base=(0.86, 0.86, 0.83))
    S('clock_hand', (0.03, 0.03, 0.035), None, rough=0.4, haze=True)
    mat_emit('tawaf_light', (1.0, 0.88, 0.66), 4.0, 'tawaf', base=(0.9, 0.85, 0.75))


# =============================================================================
# 5  GEOMETRY-NODE GROUPS
# =============================================================================
# Reveal logic shared by every built element:
#   p_on  = smoothstep((frame - t_on)  / ramp)
#   p_off = smoothstep((frame - t_off) / ramp)
#   p     = p_on * (1 - p_off)
# Meshes grow upward from their element's base; instances scale up; points
# with p ~ 0 are deleted (so nothing z-fights while hidden).

GN = {}


def gn_id(ng, name):
    for it in ng.interface.items_tree:
        if getattr(it, 'in_out', None) == 'INPUT' and it.name == name:
            return it.identifier
    raise KeyError(name)


_GN_VARIANTS = {}


def set_gn_inputs(mod, ng, values):
    """Assign a node group to a Geometry Nodes modifier and set its inputs.
    The usual way is mod[socket_identifier] = value, but some Blender builds
    refuse that ("id properties not supported for this type"). In that case a
    copy of the group is made with the values baked in as socket defaults;
    copies are shared between modifiers that use the same values."""
    mod.node_group = ng
    try:
        for name, val in values.items():
            mod[gn_id(ng, name)] = val
        return
    except (TypeError, KeyError, AttributeError):
        pass
    key = (ng.name,) + tuple((k, v.name if hasattr(v, 'name') else v)
                             for k, v in sorted(values.items()))
    var = _GN_VARIANTS.get(key)
    if var is None:
        var = ng.copy()
        var.name = f'{ng.name}_v{len(_GN_VARIANTS)}'
        # Replace every link from a Group Input socket by the value itself,
        # written straight into the socket it fed (no modifier input needed).
        for node in var.nodes:
            if node.bl_idname != 'NodeGroupInput':
                continue
            for out in node.outputs:
                if out.name not in values:
                    continue
                for lk in list(out.links):
                    target = lk.to_socket
                    var.links.remove(lk)
                    target.default_value = values[out.name]
        _GN_VARIANTS[key] = var
    mod.node_group = var


def gn_attr(nt, name, dtype='FLOAT', loc=(0, 0)):
    n = N(nt, 'GeometryNodeInputNamedAttribute', loc, data_type=dtype)
    n.inputs['Name'].default_value = name
    return n.outputs['Attribute']


def gn_maprange(nt, val, a, b, loc=(0, 0)):
    n = N(nt, 'ShaderNodeMapRange', loc, data_type='FLOAT', interpolation_type='SMOOTHSTEP')
    n.clamp = True
    feed(nt, n.inputs[0], val)
    feed(nt, n.inputs[1], a)
    feed(nt, n.inputs[2], b)
    n.inputs[3].default_value = 0.0
    n.inputs[4].default_value = 1.0
    return n.outputs[0]


def gn_reveal_factor(nt, ramp):
    st = N(nt, 'GeometryNodeInputSceneTime', (-1400, 300))
    fr = st.outputs['Frame']
    ton = gn_attr(nt, 't_on', loc=(-1400, 100))
    toff = gn_attr(nt, 't_off', loc=(-1400, -100))
    p_on = gn_maprange(nt, fr, ton, math_node(nt, 'ADD', ton, ramp, (-1150, 100)), (-950, 150))
    p_off = gn_maprange(nt, fr, toff, math_node(nt, 'ADD', toff, ramp, (-1150, -100)), (-950, -100))
    return math_node(nt, 'MULTIPLY', p_on, math_node(nt, 'SUBTRACT', 1.0, p_off, (-750, -100)), (-600, 0))


def gn_new(name, inputs):
    ng = bpy.data.node_groups.new(name, 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    for nm, st, dv in inputs:
        s = ng.interface.new_socket(nm, in_out='INPUT', socket_type=st)
        if dv is not None:
            s.default_value = dv
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    gi = N(ng, 'NodeGroupInput', (-1700, 0))
    go = N(ng, 'NodeGroupOutput', (900, 0))
    return ng, gi, go


def build_gn_groups():
    # --- reveal for built meshes -------------------------------------------
    ng, gi, go = gn_new('GN_RevealMesh', [('Ramp', 'NodeSocketFloat', float(RAMP))])
    p = gn_reveal_factor(ng, gi.outputs['Ramp'])
    dele = N(ng, 'GeometryNodeDeleteGeometry', (0, 200), domain='POINT')
    link(ng, gi.outputs['Geometry'], dele.inputs['Geometry'])
    link(ng, math_node(ng, 'LESS_THAN', p, 0.03, (-300, 250)), dele.inputs['Selection'])
    pos = N(ng, 'GeometryNodeInputPosition', (-600, -300))
    sep = N(ng, 'ShaderNodeSeparateXYZ', (-400, -300))
    link(ng, pos.outputs[0], sep.inputs[0])
    base = gn_attr(ng, 'base', loc=(-600, -500))
    dz = math_node(ng, 'SUBTRACT', sep.outputs['Z'], base, (-200, -400))
    dz = math_node(ng, 'MULTIPLY', dz, p, (-50, -400))
    z = math_node(ng, 'ADD', dz, base, (100, -400))
    cmb = N(ng, 'ShaderNodeCombineXYZ', (250, -300))
    link(ng, sep.outputs['X'], cmb.inputs['X'])
    link(ng, sep.outputs['Y'], cmb.inputs['Y'])
    link(ng, z, cmb.inputs['Z'])
    sp = N(ng, 'GeometryNodeSetPosition', (450, 0))
    link(ng, dele.outputs[0], sp.inputs['Geometry'])
    link(ng, cmb.outputs[0], sp.inputs['Position'])
    link(ng, sp.outputs[0], go.inputs['Geometry'])
    GN['reveal_mesh'] = ng

    # --- instancing with reveal --------------------------------------------
    for orbit in (False, True):
        name = 'GN_Orbit' if orbit else 'GN_Instances'
        ng, gi, go = gn_new(name, [('Instance', 'NodeSocketObject', None),
                                   ('Ramp', 'NodeSocketFloat', float(RAMP)),
                                   ('Uniform', 'NodeSocketFloat', 0.0)])
        p = gn_reveal_factor(ng, gi.outputs['Ramp'])
        dele = N(ng, 'GeometryNodeDeleteGeometry', (-300, 300), domain='POINT')
        link(ng, gi.outputs['Geometry'], dele.inputs['Geometry'])
        link(ng, math_node(ng, 'LESS_THAN', p, 0.03, (-450, 350)), dele.inputs['Selection'])
        geo = dele.outputs[0]
        rot = gn_attr(ng, 'rot', loc=(-600, -500))
        if orbit:
            # circumambulation: counter-clockwise around the Kaaba, widening
            # on the Hijr Isma'il side (+Y) so paths pass outside it
            st = N(ng, 'GeometryNodeInputSceneTime', (-1400, -700))
            a0 = gn_attr(ng, 'a0', loc=(-1400, -850))
            spd = gn_attr(ng, 'spd', loc=(-1400, -1000))
            rad = gn_attr(ng, 'rad', loc=(-1400, -1150))
            bul = gn_attr(ng, 'bulge', loc=(-1400, -1300))
            a = math_node(ng, 'ADD', a0, math_node(ng, 'MULTIPLY', spd, st.outputs['Seconds'], (-1200, -900)), (-1050, -850))
            s = math_node(ng, 'SINE', a, None, (-900, -800))
            c = math_node(ng, 'COSINE', a, None, (-900, -950))
            sp_ = math_node(ng, 'MAXIMUM', s, 0.0, (-750, -800))
            sp2 = math_node(ng, 'MULTIPLY', sp_, sp_, (-600, -800))
            r = math_node(ng, 'ADD', rad, math_node(ng, 'MULTIPLY', bul, sp2, (-450, -900)), (-300, -900))
            pos = N(ng, 'GeometryNodeInputPosition', (-600, -1100))
            sepp = N(ng, 'ShaderNodeSeparateXYZ', (-450, -1100))
            link(ng, pos.outputs[0], sepp.inputs[0])
            cm = N(ng, 'ShaderNodeCombineXYZ', (-150, -900))
            link(ng, math_node(ng, 'MULTIPLY', r, c, (-300, -1000)), cm.inputs['X'])
            link(ng, math_node(ng, 'MULTIPLY', r, s, (-300, -1100)), cm.inputs['Y'])
            link(ng, sepp.outputs['Z'], cm.inputs['Z'])
            spn = N(ng, 'GeometryNodeSetPosition', (-100, 300))
            link(ng, geo, spn.inputs['Geometry'])
            link(ng, cm.outputs[0], spn.inputs['Position'])
            geo = spn.outputs[0]
            rot = math_node(ng, 'ADD', a, math.pi * 0.5, (-150, -600))
        oi = N(ng, 'GeometryNodeObjectInfo', (-300, 0), transform_space='ORIGINAL')
        link(ng, gi.outputs['Instance'], oi.inputs['Object'])
        oi.inputs['As Instance'].default_value = True
        rc = N(ng, 'ShaderNodeCombineXYZ', (0, -400))
        link(ng, rot, rc.inputs['Z'])
        svec = gn_attr(ng, 'svec', 'FLOAT_VECTOR', (-300, -700))
        px = math_node(ng, 'SUBTRACT', 1.0, math_node(
            ng, 'MULTIPLY', gi.outputs['Uniform'], math_node(ng, 'SUBTRACT', 1.0, p, (-450, -800)), (-300, -850)), (-150, -850))
        fv = N(ng, 'ShaderNodeCombineXYZ', (0, -800))
        link(ng, px, fv.inputs['X'])
        link(ng, px, fv.inputs['Y'])
        link(ng, p, fv.inputs['Z'])
        sc = N(ng, 'ShaderNodeVectorMath', (200, -700), operation='MULTIPLY')
        link(ng, svec, sc.inputs[0])
        link(ng, fv.outputs[0], sc.inputs[1])
        iop = N(ng, 'GeometryNodeInstanceOnPoints', (450, 0))
        link(ng, geo, iop.inputs['Points'])
        link(ng, oi.outputs['Geometry'], iop.inputs['Instance'])
        link(ng, rc.outputs[0], iop.inputs['Rotation'])
        link(ng, sc.outputs[0], iop.inputs['Scale'])
        link(ng, iop.outputs[0], go.inputs['Geometry'])
        GN['orbit' if orbit else 'instances'] = ng


def make_points_object(name, coll, proto, recs, uniform=0.0, ramp=RAMP):
    if not recs:
        return None
    me = bpy.data.meshes.new(name)
    me.from_pydata([(r[0], r[1], r[2]) for r in recs], [], [])

    def fl(nm, vals):
        a = me.attributes.new(nm, 'FLOAT', 'POINT')
        a.data.foreach_set('value', vals)

    def vec(nm, vals):
        a = me.attributes.new(nm, 'FLOAT_VECTOR', 'POINT')
        a.data.foreach_set('vector', [c for v in vals for c in v])
    fl('rot', [r[3] for r in recs])
    vec('svec', [(r[4], r[5], r[6]) for r in recs])
    fl('t_on', [r[7] for r in recs])
    fl('t_off', [r[8] for r in recs])
    vec('col', [r[9] for r in recs])
    me.update()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    mod = ob.modifiers.new('Instances', 'NODES')
    ng = GN['instances']
    set_gn_inputs(mod, ng, {'Instance': PROTO[proto], 'Ramp': float(ramp),
                            'Uniform': float(uniform)})
    return ob


def make_orbit_object(name, coll, proto, recs, ramp=RAMP):
    """recs: (a0, rad, z, spd, bulge, scale, t_on, t_off, col)"""
    if not recs:
        return None
    me = bpy.data.meshes.new(name)
    me.from_pydata([(r[1] * math.cos(r[0]), r[1] * math.sin(r[0]), r[2]) for r in recs], [], [])
    for nm, idx in (('a0', 0), ('rad', 1), ('spd', 3), ('bulge', 4), ('t_on', 6), ('t_off', 7)):
        a = me.attributes.new(nm, 'FLOAT', 'POINT')
        a.data.foreach_set('value', [r[idx] for r in recs])
    a = me.attributes.new('rot', 'FLOAT', 'POINT')
    a.data.foreach_set('value', [0.0] * len(recs))
    a = me.attributes.new('svec', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', [c for r in recs for c in (r[5], r[5], r[5])])
    a = me.attributes.new('col', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', [c for r in recs for c in r[8]])
    me.update()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    mod = ob.modifiers.new('Orbit', 'NODES')
    ng = GN['orbit']
    set_gn_inputs(mod, ng, {'Instance': PROTO[proto], 'Ramp': float(ramp), 'Uniform': 1.0})
    return ob


# =============================================================================
# 6  PROTOTYPES FOR INSTANCING
# =============================================================================
# Built once, parked far below the terrain (never seen), and instanced by
# the geometry-node groups.

PROTO = {}


def proto(name, coll, builder):
    m = MB('P_' + name)
    builder(m)
    ob = m.build(coll, reveal=False, location=(0, 0, -5000))
    PROTO[name] = ob
    return ob


def build_prototypes(coll):
    def timber_post(m):
        m.box(0, 0, 0, 0.34, 0.34, 3.2, 'timber')
        m.box(0, 0, 3.2, 0.9, 0.34, 0.2, 'timber')

    def col_umayyad(m):
        m.box(0, 0, 0, 0.78, 0.78, 0.28, 'marble_white')
        m.cyl(0, 0, 0.28, 4.6, 0.30, 0.27, 12, 'marble_white')
        m.cyl(0, 0, 4.6, 4.95, 0.30, 0.42, 8, 'stone_warm', smooth=False)
        m.box(0, 0, 4.95, 0.9, 0.9, 0.05, 'stone_warm')

    def col_abbasid(m):
        m.box(0, 0, 0, 0.92, 0.92, 0.32, 'marble_white')
        m.cyl(0, 0, 0.32, 5.15, 0.36, 0.32, 12, 'marble_white')
        m.cyl(0, 0, 5.15, 5.55, 0.36, 0.5, 8, 'stone_abbasid', smooth=False)
        m.box(0, 0, 5.55, 1.05, 1.05, 0.05, 'stone_abbasid')

    def arch_umayyad(m):
        m.arch_panel(0, 0, 0, 4.0, 5.0, 7.0, 0.7, 0.8, 0.0, 'stone_ablaq')

    def arch_abbasid(m):
        m.arch_panel(0, 0, 0, 5.0, 5.6, 8.4, 0.8, 1.0, 0.25, 'stone_abbasid')

    def arch_ottoman(m):
        m.arch_panel(0, 0, 0, 5.0, 5.6, 8.45, 0.95, 1.0, 0.75, 'stone_ottoman')
        m.box(0, 0, 8.45, 5.0, 1.0, 0.25, 'stone_ottoman')

    def dome_ottoman(m):
        m.cyl(0, 0, 0, 0.55, 2.05, 2.05, 8, 'plaster_white', smooth=False)
        m.dome(0, 0, 0.55, 2.0, 16, 6, 'plaster_white')
        m.cyl(0, 0, 2.5, 3.0, 0.08, 0.02, 6, 'gold')

    def merlon(m):
        m.box(0, 0, 0, 1.0, 0.6, 0.55, 'stone_abbasid')
        m.box(0, 0, 0.55, 0.6, 0.6, 0.35, 'stone_abbasid')

    def lantern(m):
        m.box(0, 0, -1.0, 0.04, 0.04, 1.0, 'metal_gray')
        m.cyl(0, 0, -1.55, -1.0, 0.22, 0.26, 8, 'lamp_warm', smooth=False)
        m.cyl(0, 0, -1.0, -0.8, 0.28, 0.05, 8, 'gold', smooth=False)

    def lamp_post(m):
        m.cyl(0, 0, 0, 9.0, 0.16, 0.10, 8, 'metal_gray')
        m.box(0, 0, 8.6, 2.4, 0.12, 0.12, 'metal_gray')
        m.box(0, 0, 8.6, 0.12, 2.4, 0.12, 'metal_gray')
        for (x, y) in ((1.15, 0), (-1.15, 0), (0, 1.15), (0, -1.15)):
            m.cyl(x, y, 8.0, 8.6, 0.22, 0.18, 8, 'lamp_electric')
        m.cyl(0, 0, 9.0, 9.7, 0.3, 0.25, 8, 'lamp_electric')

    def plaza_lamp(m):
        m.cyl(0, 0, 0, 10.0, 0.18, 0.12, 8, 'metal_gray')
        m.cyl(0, 0, 10.0, 11.2, 0.5, 0.35, 8, 'lamp_plaza')
        m.cyl(0, 0, 11.2, 11.5, 0.6, 0.05, 8, 'metal_gray')

    def fixture(m):
        m.box(0, 0, 0, 0.22, 0.12, 0.55, 'column_fixture')

    def saudi_pier(m):
        m.box(0, 0, 0, 1.2, 1.2, 5.6, 'saudi_stone')

    def saudi_arch(m):
        m.arch_panel(0, 0, 0, 6.0, 5.6, 10.6, 1.0, 1.2, 0.9, 'saudi_stone')
        m.box(0, 0, 10.6, 6.0, 1.3, 0.6, 'saudi_stone')

    def modern_pier(m):
        m.box(0, 0, 0, 1.4, 1.4, 6.4, 'modern_marble')

    def modern_arch(m):
        m.arch_panel(0, 0, 0, 8.0, 6.4, 9.4, 1.0, 1.4, 1.2, 'modern_marble')
        m.box(0, 0, 9.4, 8.0, 1.4, 0.6, 'modern_marble')

    def skylight(m):
        m.cyl(0, 0, 0, 0.8, 3.1, 3.1, 12, 'modern_marble', smooth=False)
        m.dome(0, 0, 0.8, 3.0, 16, 6, 'modern_marble')

    def house(m, var):
        m.box(0, 0, 0, 1.0, 1.0, 1.0, 'house')
        m.box(0, 0.5, 1.0, 1.0, 0.04, 0.07, 'house')
        m.box(0, -0.5, 1.0, 1.0, 0.04, 0.07, 'house')
        m.box(0.5, 0, 1.0, 0.04, 1.0, 0.07, 'house')
        m.box(-0.5, 0, 1.0, 0.04, 1.0, 0.07, 'house')
        if var >= 1:     # projecting timber window bay (rawashin-like, simplified)
            m.box(0.0, -0.52, 0.45, 0.32, 0.06, 0.38, 'timber')
        if var == 2:
            m.box(0.25, 0.25, 1.0, 0.4, 0.4, 0.35, 'house')

    def block(m):
        m.box(0, 0, 0, 1.0, 1.0, 0.92, 'city')
        m.box(0, 0, 0.92, 0.82, 0.82, 0.08, 'city')
        m.box(0.15, 0.1, 1.0, 0.25, 0.2, 0.03, 'concrete')

    def tower(m):
        m.box(0, 0, 0, 1.0, 1.0, 0.86, 'city_tower')
        m.box(0, 0, 0.86, 0.78, 0.78, 0.1, 'city_tower')
        m.box(0, 0, 0.96, 0.5, 0.5, 0.04, 'concrete')

    def figure(m):
        m.cyl(0, 0, 0, 1.42, 0.24, 0.17, 7, 'figure', smooth=False)
        m.cyl(0, 0, 1.42, 1.66, 0.11, 0.09, 6, 'figure', smooth=False)

    def dot(m):
        m.dome(0, 0, 0, 0.22, 8, 3, 'tawaf_light')

    def vent(m):
        m.box(0, 0, 0, 3.0, 2.0, 1.6, 'metal_gray')
        m.box(0, 0, 1.6, 2.6, 1.6, 0.1, 'concrete')

    def escalator(m):
        m.box(0, 0, 0, 6.0, 3.2, 4.0, 'modern_marble')
        m.box(0, -1.62, 0.2, 4.6, 0.06, 3.2, 'glass_dark')

    def cooling(m):
        m.cyl(0, 0, 0, 7.0, 4.2, 3.4, 16, 'concrete')
        m.cyl(0, 0, 7.0, 7.2, 2.6, 2.6, 16, 'metal_gray')

    def tank(m):
        m.cyl(0, 0, 0, 9.0, 7.0, 7.0, 20, 'concrete')
        m.dome(0, 0, 9.0, 7.0, 20, 4, 'concrete', hs=0.25)

    for nm, fn in (('timber_post', timber_post), ('col_umayyad', col_umayyad),
                   ('col_abbasid', col_abbasid), ('arch_umayyad', arch_umayyad),
                   ('arch_abbasid', arch_abbasid), ('arch_ottoman', arch_ottoman),
                   ('dome_ottoman', dome_ottoman), ('merlon', merlon), ('lantern', lantern),
                   ('lamp_post', lamp_post), ('plaza_lamp', plaza_lamp), ('fixture', fixture),
                   ('saudi_pier', saudi_pier), ('saudi_arch', saudi_arch),
                   ('modern_pier', modern_pier), ('modern_arch', modern_arch),
                   ('skylight', skylight), ('block', block), ('tower', tower),
                   ('figure', figure), ('dot', dot), ('vent', vent), ('escalator', escalator),
                   ('cooling', cooling), ('tank', tank)):
        proto(nm, coll, fn)
    for v in range(3):
        proto(f'house{v}', coll, lambda m, v=v: house(m, v))


# =============================================================================
# 7  TERRAIN AND PARCHMENT PLAN
# =============================================================================
# The ground is real: relief from the public SRTM elevation model (NASA/USGS,
# via the AWS Terrain Tiles open dataset), sampled every 30 m over 3.6 km in
# the plan frame. The city's buildings were filtered out and the local valley
# floor subtracted, so the numbers are mountain height above the valley in
# 0.5 m steps: Abu Qubays and the ridges to the east and south-east, the
# Hindi and Qu'ayqi'an ridges to the west and north-west. The valley floor is
# z = 0; the Haram, the Clock Tower podium and other levelled sites are kept
# flat, as they are today. Decoded once, nothing is downloaded at run time.
DEM_N, DEM_X0, DEM_STEP = 121, -1800.0, 30.0
TERRAIN_DEM = (
    'eNrFnQd8l9W9/8/5ZS8SyCIhgZBFCJuw9x5hhA1C2EP2RpYskS2ggggKDtx721qt1to97u20t3vc9mprW2ur9t7e9vb//n6e'
    'J4MpaO7953n9kvx+ecb5nO8e5yTLNXGx7sKvKJfkclxbN9BNc9e6lW4Vx0p+m+oGua6upxvtFrjt7jZ3v3vUPeGeck+6h9wp'
    'd8BtcNVumOvterk+vHpwbkfu0pqjI++HuslukVvntrnd7qC7heuPu0Nui1vOsdHtc7e7e7jPU+4l97r7ivu6+5p7w73gzrr9'
    'brVbwr2P8Jx/dX9yKb7Al/oWPs7/xn3VPct9VrkJbjijqnZb3d3uNfcD9xv3jvuje5ezf+9+6b7hnmN8Ozkv22W6ZBe5COIU'
    'l88oh7oZGs31jPJ6dx2YJ/HZIDcWxNvcre4u94AwP+Ee5I6H3GY3343jjME6Brq+rpvr5Nq7Dq6LG+DGuNmMfTvYDrqb3M1c'
    'f9jtcCvcPM3Dbt3vIfe0+7T7nPsSWL4C4heZhT381f5+F1h+4f7pcnyZbw/mxv5P7rvuVcZwg5vpKrn/LObvDq7/lvu5exus'
    '73L8zv3UfZl5PAHiNa6pywLb+Yi9i3apriUUqnRz3Hq3C+rdxLGfGVzqrnFVbjyfb+D9ce5/N5R+gHHdzhnXQ4upzPUIN5Jr'
    'R3MMA3c/kA90o7hyOXhv4qrj4D0C7h18MhM+mgMHbWEmjrt73WPQ42Wo/EWO192n+GQfz72RGX0OfO+5ZF/oO/quvFr4aP82'
    'n73BrG/juRPEeafc8yB80/07iP8E4rfdv7nPu8dBvBuaZV+Eqz0UjuPzIugzys2FwvvFgSd5BTSZxRhngm0T4zjIZ7dwt9vd'
    'MbDsgm+qmZFKrhznpsAh0zl3Ksd07rQMVIc4805GdSuzuB2cs+D0ybrbWnDt4xlnwfwsnP0qlP4sKO/hCQd5+pPQ/Rfuby7V'
    'F/suvjdHR5/no/y7cPCb7hE9eRkjOAWXfN59G15+173PDL0NjxviO3j2LnDFn4c34mJcgmsE7YtcBRSqhp/2gOmUO81Ib4cy'
    'hnk2WGa6hfDoJui6k5EedkdBvJf3C+D8MRwTOWMBcrAUXGuY3a1caYjOcJzk3O2McR50n8JrNny9nLM264y74Zkn4OeXeD3K'
    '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'
)
_DEM = []


def valley_edges(y):
    """Rough west and east edges of the valley floor at plan row y."""
    g = _dem_grid()
    j = min(DEM_N - 1, max(0, int(round((y - DEM_X0) / DEM_STEP))))
    row = g[j]
    i0 = int(round(-DEM_X0 / DEM_STEP))
    w = e = i0
    while w > 0 and row[w - 1] < 2.0:
        w -= 1
    while e < DEM_N - 1 and row[e + 1] < 2.0:
        e += 1
    return DEM_X0 + w * DEM_STEP, DEM_X0 + e * DEM_STEP


def _dem_grid():
    if _DEM:
        return _DEM
    import array
    import base64
    import zlib
    a = array.array('H')
    a.frombytes(zlib.decompress(base64.b64decode(''.join(TERRAIN_DEM))))
    if sys.byteorder == 'big':
        a.byteswap()
    for j in range(DEM_N):
        y = DEM_X0 + j * DEM_STEP
        row = []
        for i in range(DEM_N):
            x = DEM_X0 + i * DEM_STEP
            h = a[j * DEM_N + i] * 0.5
            if h > 0.0:
                # levelled ground: the Haram and the modern sites around it
                d = 0.0 if in_poly(x, y, ALL_HARAM) else dist_to_poly(x, y, ALL_HARAM)
                f = clamp01((d - 45.0) / 160.0)
                f = f * f * (3.0 - 2.0 * f)
                for z in MODERN_ZONES[:-4] + MODERN_ZONES[-3:]:
                    for k, m in enumerate((90.0, 60.0, 30.0, 0.0)):
                        if in_zone(x, y, z, m):
                            f = min(f, 1.0 - (k + 1) / 4.0)
                            break
                h *= f
            row.append(h)
        _DEM.append(row)
    return _DEM


def terrain_h(x, y):
    g = _dem_grid()
    u = (x - DEM_X0) / DEM_STEP
    v = (y - DEM_X0) / DEM_STEP
    u = min(DEM_N - 1.001, max(0.0, u))
    v = min(DEM_N - 1.001, max(0.0, v))
    i, j = int(u), int(v)
    fu, fv = u - i, v - j
    h = lerp(lerp(g[j][i], g[j][i + 1], fu), lerp(g[j + 1][i], g[j + 1][i + 1], fu), fv)
    if h <= 0.05:
        return 0.0
    # granite detail on the slopes
    r = ridged(x * 0.012 + 3.1, y * 0.012 - 1.7)
    return h + (r - 0.25) * 9.0 * min(1.0, h / 40.0)


def build_terrain(coll):
    n = TERRAIN_RES
    s = TERRAIN_SIZE
    verts, faces = [], []
    for j in range(n + 1):
        y = -s / 2 + s * j / n
        for i in range(n + 1):
            x = -s / 2 + s * i / n
            verts.append((x, y, terrain_h(x, y)))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new('Terrain')
    me.from_pydata(verts, [], faces)
    me.materials.append(MAT['terrain'])
    me.polygons.foreach_set('use_smooth', [True] * len(faces))
    me.update()
    ob = bpy.data.objects.new('Terrain', me)
    coll.objects.link(ob)
    # far horizon apron so the edge of the grid is never seen
    m = MB('Terrain_Apron')
    m.boxr(-9000, 9000, -9000, 9000, -0.8, -0.3, 'terrain')
    m.build(coll, reveal=False)
    return ob


def ink_curve(name, coll, splines, width, mat, t0, t1, z=0.32):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = width
    cu.bevel_resolution = 0
    cu.bevel_factor_mapping_end = 'SPLINE'
    for pts_ in splines:
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts_) - 1)
        for i, (x, y) in enumerate(pts_):
            sp.points[i].co = (x, y, 0.0, 1.0)
    cu.materials.append(MAT[mat])
    ob = bpy.data.objects.new(name, cu)
    ob.location = (0, 0, z)
    ob.scale = (1, 1, 0.2)
    coll.objects.link(ob)
    cu.bevel_factor_end = 0.0
    cu.keyframe_insert('bevel_factor_end', frame=F(t0))
    cu.bevel_factor_end = 1.0
    cu.keyframe_insert('bevel_factor_end', frame=F(t1))
    ob.visible_shadow = False
    return ob


def rect_pts(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)]


def dashed_rect(x0, x1, y0, y1, dash=4.0, gap=2.5):
    out = []
    for (a, b) in ((( x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
        L = math.dist(a, b)
        t = 0.0
        while t < L:
            t2 = min(L, t + dash)
            out.append([(lerp(a[0], b[0], t / L), lerp(a[1], b[1], t / L)),
                        (lerp(a[0], b[0], t2 / L), lerp(a[1], b[1], t2 / L))])
            t = t2 + gap
    return out


def build_plan(coll):
    """The opening drawing: parchment disc plus ink lines tracing the Kaaba,
    the open courtyard, early routes and measured outlines of later growth."""
    m = MB('Parchment')
    seg = 72
    vs = [(0, 0, 0.12)] + [(175 * math.cos(2 * math.pi * i / seg), 175 * math.sin(2 * math.pi * i / seg), 0.12)
                           for i in range(seg)]
    m.add(vs, [(0, i + 1, (i + 1) % seg + 1) for i in range(seg)], 'parchment')
    pob = m.build(coll, reveal=False)
    pob.visible_shadow = False
    a, b = T['ink_start'], T['ink_end']
    hx, hy = KAABA_X / 2, KAABA_Y / 2
    ink_curve('Ink_Kaaba', coll, [rect_pts(-hx, hx, -hy, hy)], 0.38, 'ink', a, a + 0.9)
    hijr = [(5.6 * math.cos(math.radians(t)), 6.0 + 8.6 * math.sin(math.radians(t)))
            for t in range(12, 169, 6)]
    ink_curve('Ink_Hijr', coll, [hijr], 0.3, 'ink', a + 0.5, a + 1.2)
    circle = [(22 * math.cos(2 * math.pi * i / 96), 22 * math.sin(2 * math.pi * i / 96)) for i in range(97)]
    ink_curve('Ink_Courtyard', coll, [circle], 0.36, 'ink', a + 0.8, a + 1.9)
    axes = [[(-140, 0), (-24, 0)], [(24, 0), (140, 0)], [(0, -150), (0, -24)], [(0, 24), (0, 150)]]
    ink_curve('Ink_Axes', coll, axes, 0.14, 'ink_light', a + 0.4, a + 1.6)
    routes = []
    for ang in ROUTE_ANGLES:
        ar = math.radians(ang)
        line = []
        for k in range(13):
            r = 24 + k * 11.0
            wob = 2.5 * math.sin(k * 0.9 + ang)
            line.append((r * math.cos(ar) - wob * math.sin(ar), r * math.sin(ar) + wob * math.cos(ar)))
        routes.append(line)
    ink_curve('Ink_Routes', coll, routes, 0.28, 'ink', a + 1.4, a + 2.6)
    outlines = []
    for r_ in ((-30, 30, -34, 34), (-38, 38, -44, 44), (-44, 44, -52, 52), H_RECT):
        outlines += dashed_rect(*r_)
    ink_curve('Ink_Measured', coll, outlines, 0.18, 'ink_light', a + 2.0, b)
    ticks = []
    for k in range(-14, 15):
        if k == 0:
            continue
        L = 1.6 if k % 5 == 0 else 0.8
        ticks.append([(k * 10, -L), (k * 10, L)])
        ticks.append([(-L, k * 10), (L, k * 10)])
    ink_curve('Ink_Ticks', coll, ticks, 0.12, 'ink_light', a + 1.0, a + 2.4)


# =============================================================================
# 8  THE KAABA AND THE MATAF
# =============================================================================

def build_kaaba(coll):
    """Stone courses rise course by course (the tradition of raising the
    foundations, shown without figures); the kiswa is then lowered from the
    roof edge like a cloth unrolled. Door, spout, Hijr wall and the Maqam
    are kept simple and modest."""
    m = MB('Kaaba_Stone')
    t0, t1 = F(T['kaaba_courses'][0]), F(T['kaaba_courses'][1])
    courses = 16
    ch = KAABA_H / courses
    hx, hy = KAABA_X / 2, KAABA_Y / 2
    rnd = random.Random(7)
    for k in range(courses):
        z0 = k * ch
        tk = lerp(t0, t1, k / courses)
        for side in range(4):
            if side in (0, 2):
                length, y = KAABA_X, (-hy + 0.5 if side == 0 else hy - 0.5)
            else:
                length, x = KAABA_Y - 2.0, (hx - 0.5 if side == 1 else -hx + 0.5)
            u = -length / 2
            off = rnd.uniform(0, 0.6)
            first = True
            while u < length / 2 - 0.05:
                bl = rnd.uniform(1.0, 1.9) if not first else off + 0.6
                first = False
                u2 = min(length / 2, u + bl)
                c = (u + u2) / 2
                dt = (side * 0.25 + (c + length / 2) / length * 0.25) * (t1 - t0) / courses
                if side in (0, 2):
                    m.box(c, y, z0, u2 - u - 0.04, 1.0, ch - 0.035, 'kaaba_stone', tk + dt, base=z0)
                else:
                    m.box(x, c, z0, 1.0, u2 - u - 0.04, ch - 0.035, 'kaaba_stone', tk + dt, base=z0)
                u = u2
    m.boxr(-hx, hx, -hy, hy, KAABA_H - 0.5, KAABA_H, 'kaaba_stone', t1, base=KAABA_H - 0.5)
    m.boxr(-hx - 0.45, hx + 0.45, -hy - 0.45, hy + 0.45, 0, 0.32, 'marble_white', F(18.3))
    m.build(coll)

    # kiswa: open-top cloth box, origin at the top edge, scaled down from it
    k = MB('Kiswa')
    kx, ky, z0, z1 = hx + 0.08, hy + 0.08, -12.85, 0.0
    vs = [(-kx, -ky, z0), (kx, -ky, z0), (kx, ky, z0), (-kx, ky, z0),
          (-kx, -ky, z1), (kx, -ky, z1), (kx, ky, z1), (-kx, ky, z1)]
    k.add(vs, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'kiswa')
    kob = k.build(coll, reveal=False, location=(0, 0, KAABA_H + 0.05))
    kob.scale = (1, 1, 0.001)
    kob.keyframe_insert('scale', index=2, frame=F(T['kiswa'][0]))
    kob.scale = (1, 1, 1)
    kob.keyframe_insert('scale', index=2, frame=F(T['kiswa'][1]))

    d = MB('Kaaba_Details')
    td = F(T['kiswa'][1] - 0.1)
    d.box(hx + 0.16, -2.0, 2.2, 0.22, 1.9, 3.1, 'gold', td, base=2.2)        # door
    d.box(0, hy + 0.9, KAABA_H - 0.6, 0.35, 1.9, 0.3, 'gold', td, base=KAABA_H - 0.6)  # spout
    # Hijr Isma'il: low semicircular wall on the +Y side
    tt = F(T['kiswa'][0] + 0.4)
    for i in range(26):
        t_a = math.radians(12 + i * 6)
        t_b = math.radians(12 + (i + 1) * 6)
        p = []
        for (ra, rb) in ((5.6, 8.6), (7.1, 10.1)):
            p.append((ra * math.cos(t_a), 6.0 + rb * math.sin(t_a)))
            p.append((ra * math.cos(t_b), 6.0 + rb * math.sin(t_b)))
        q = [(p[0][0], p[0][1], 0), (p[1][0], p[1][1], 0), (p[3][0], p[3][1], 0), (p[2][0], p[2][1], 0)]
        d.hexa(q + [(x, y, 1.3) for (x, y, _) in q], 'marble_white', tt + i * 0.6, base=0.0)
    # Maqam Ibrahim: a small gilded enclosure in front of the door wall
    d.box(16.0, -1.6, 0, 1.6, 1.6, 0.4, 'marble_white', tt)
    d.box(16.0, -1.6, 0.4, 1.2, 1.2, 2.0, 'gold', tt)
    d.dome(16.0, -1.6, 2.4, 0.62, 12, 4, 'gold', tt, base=0.0)
    d.build(coll)


def build_mataf_and_paving(coll):
    m = MB('Paving')
    # Ottoman: paved oval around the Kaaba and walkways toward the arcades
    a, b = F(T['ottoman_paving'][0]), F(T['ottoman_paving'][1])
    off = (F(T['saudi_paving'][0]), F(T['saudi_paving'][1]))
    seg = 40
    for i in range(seg):
        t_a, t_b = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
        q = [(0, 0, 0), (20 * math.cos(t_a), 22 * math.sin(t_a), 0),
             (20 * math.cos(t_b), 22 * math.sin(t_b), 0), (0, 0, 0)]
        m.hexa(q + [(x, y, 0.06) for (x, y, _) in q], 'marble_floor',
               lerp(a, b, i / seg), lerp(off[0], off[1], 0.2), base=0.0)
    for ang in (0, 90, 180, 270, 45, 135, 225, 315):
        ar = math.radians(ang)
        r1 = 70.0 if ang % 90 == 0 else 85.0
        cx, cy = math.cos(ar) * (20 + r1) / 2, math.sin(ar) * (20 + r1) / 2
        m.box(cx, cy, 0, r1 - 20, 3.2, 0.05, 'marble_floor', b, off[0], rot=ar)
    # Saudi: the whole courtyard paved in pale marble
    x0, x1, y0, y1 = COURT
    nx, ny = 8, 10
    for i in range(nx):
        for j in range(ny):
            cx = lerp(x0, x1, (i + 0.5) / nx)
            cy = lerp(y0, y1, (j + 0.5) / ny)
            t = lerp(off[0], off[1], math.hypot(cx, cy) / 90.0)
            m.box(cx, cy, 0, (x1 - x0) / nx + 0.02, (y1 - y0) / ny + 0.02, 0.1, 'marble_floor', t, base=0.0)
    m.build(coll)

    # Zamzam building of the Ottoman era (later removed when the well was
    # moved below ground in the Saudi works)
    z = MB('Zamzam_Building')
    t, toff = F(17.6), F(20.6)
    z.box(15.0, -18.0, 0, 7.0, 7.0, 4.6, 'stone_ottoman', t, toff)
    z.dome(15.0, -18.0, 4.6, 3.2, 16, 5, 'plaster_white', t, toff, base=4.6)
    z.build(coll)

    # flood of 1630: shallow muddy water rises across the courtyard and recedes
    w = MB('Flood_1630')
    w.boxr(COURT[0] - 1, COURT[1] + 1, COURT[2] - 1, COURT[3] + 1, -0.05, 0.0, 'flood_water')
    wob = w.build(coll, reveal=False)
    f0, f1 = T['flood']
    for sec, zz in ((0, -3.0), (f0, -3.0), (f0 + 0.25, 0.9), (f1 - 0.3, 0.7), (f1, -3.0)):
        wob.location.z = zz
        wob.keyframe_insert('location', index=2, frame=F(sec))


# =============================================================================
# 9  OLD MAKKAH AND THE MODERN CITY
# =============================================================================

# Zones cleared by each expansion: (start s, end s, [rects]).
CLEAR = [
    (6.4, 7.0, [(-31, 31, -35, 35)]),                               # Umar
    (8.0, 8.6, [(-39, 39, -45, 45)]),                               # Uthman
    (9.8, 10.4, [(-46, 46, -54, 54)]),                              # Ibn al-Zubayr
    (11.9, 12.3, [(-47, 47, -55, 55)]),                             # Umayyad
    (14.6, 15.2, [(-69, 47, -55, 85)]),                             # al-Mansur
    (15.8, 16.4, [(-69, 65, -87, 85)]),                             # al-Mahdi
    (20.2, 21.0, [SAUDI1_POLY, MASA_POLY, SOUTH_PLAZA]),                    # early Saudi
    (22.3, 23.0, [FAHD_POLY, WEST_PLAZA]),                                  # King Fahd
    (24.8, 25.4, [NORTH_HULL, CLOCK_PODIUM, (285, 380, 95, 290)]),          # King Abdullah
]
MODERN_ZONES = [z for (_, _, zs) in CLEAR[6:] for z in zs] + [
    ALL_HARAM,
    (-480, -360, -340, -260),       # cooling plant
    (150, 340, -350, -185),         # tower cluster
    (-40, 60, 690, 820),            # bus terminal
]


def near_route(x, y, width=4.0, rmax=520.0):
    r = math.hypot(x, y)
    if r > rmax:
        return False
    for ang in ROUTE_ANGLES:
        ar = math.radians(ang)
        along = x * math.cos(ar) + y * math.sin(ar)
        if along < 0:
            continue
        perp = abs(-x * math.sin(ar) + y * math.cos(ar))
        if perp < width:
            return True
    return False


def clear_time(x, y):
    for (s0, s1, zones) in CLEAR:
        for r in zones:
            if in_zone(x, y, r):
                return lerp(F(s0), F(s1), clamp01(math.hypot(x, y) / 300.0))
    return None


def build_city(coll):
    rnd = random.Random(SEED + 1)
    houses = [pts(f'Houses_{v}', f'house{v}') for v in range(3)]
    s = OLD_CITY_SPACING
    rng = int(1100 / s)
    c0, c1 = T['city']
    for j in range(-rng, rng + 1):
        for i in range(-rng, rng + 1):
            x = i * s + rnd.uniform(-2.0, 2.0)
            y = j * s + rnd.uniform(-2.0, 2.0)
            r = math.hypot(x, y)
            # a lighter city so the eye stays on the sanctuary: houses thin out with distance
            if r < 27.0 or r > 700 or rnd.random() < 0.5 + 0.45 * (r / 700.0):
                continue
            h0 = terrain_h(x, y)
            if h0 > 22.0 or near_route(x, y):     # old houses climbed the lower slopes
                continue
            if (i % 7 == 0 and r > 120) or (j % 9 == 0 and r > 160):
                continue          # secondary lanes
            ton = F(T['houses_first']) + ((r - 27) / 673.0) ** 1.6 * (F(18.5) - F(T['houses_first']))
            toff = clear_time(x, y)
            if toff is None:
                toff = lerp(F(c0) - 6, F(c1) - 10, clamp01(r / 700.0)) + rnd.uniform(0, 10)
            sx, sy = rnd.uniform(7, s - 1.5), rnd.uniform(7, s - 1.5)
            sz = rnd.choice((5.5, 6.5, 8.0, 9.5, 11.0))
            t = rnd.uniform(0.85, 1.12)
            col = (t, t * rnd.uniform(0.95, 1.02), t * rnd.uniform(0.9, 1.0))
            if h0 > 0.0:
                sz += 2.0
            houses[rnd.randrange(3)].append(rec(x, y, max(0.0, h0 - 2.0), rnd.uniform(-0.05, 0.05), (sx, sy, sz),
                                                ton + rnd.uniform(0, 6), toff, col))

    blocks = pts('City_Blocks', 'block')
    towers = pts('City_Towers', 'tower')
    s = MODERN_CITY_SPACING
    rng = int(1500 / s)
    for j in range(-rng, rng + 1):
        for i in range(-rng, rng + 1):
            x = i * s + rnd.uniform(-4, 4)
            y = j * s + rnd.uniform(-4, 4)
            r = math.hypot(x, y)
            if r > 1000 or r < 120 or rnd.random() < 0.5 + 0.4 * (r / 1000.0):
                continue
            if any(in_zone(x, y, z, 14) for z in MODERN_ZONES):
                continue
            if abs(x) < 16 and (y > 590 or y < -185):
                continue          # main avenues
            if abs(y) < 14 and x < -294:
                continue
            h0 = terrain_h(x, y)
            if h0 > 26.0:
                continue          # leave the granite slopes bare
            near = r < 450
            sx, sy = rnd.uniform(18, 30), rnd.uniform(18, 30)
            sz = rnd.uniform(16, 48) if near else rnd.uniform(10, 28)
            if not near and rnd.random() < 0.05:
                sz = rnd.uniform(30, 45)
            ton = lerp(F(c0), F(c1), clamp01(r / 1000.0)) + rnd.uniform(0, 12)
            t = rnd.uniform(0.9, 1.08)
            blocks.append(rec(x, y, h0 - 2.5, rnd.uniform(-0.03, 0.03), (sx, sy, sz + 2.5), ton,
                              col=(t, t, t * rnd.uniform(0.94, 1.0))))
    # a cluster of tall hotel towers to the south-east (generic massing only)
    for (x, y, h, w) in ((190, -230, 150, 34), (240, -260, 185, 38), (290, -225, 130, 30),
                         (205, -300, 120, 30), (265, -315, 165, 36), (315, -290, 110, 28),
                         (170, -330, 100, 28)):
        towers.append(rec(x, y, terrain_h(x, y) - 2, 0.0, (w, w * 0.9, h), lerp(F(c0), F(c1), 0.55)))


# =============================================================================
# 10  HISTORIC ENCLOSURES AND ARCADES
# =============================================================================

STYLE = {
    'timber': dict(depth=4.8, rows=1, spacing=3.6, col='timber_post', arch=None,
                   roof_z=3.4, roof_t=0.25, roof_mat='palm_roof', wall_h=2.2, wall_t=0.8,
                   wall_mat='mudbrick', merlon=False),
    'umayyad': dict(depth=9.0, rows=2, spacing=4.0, col='col_umayyad', arch='arch_umayyad',
                    roof_z=7.0, roof_t=0.5, roof_mat='timber_dark', wall_h=7.6, wall_t=1.4,
                    wall_mat='stone_warm', merlon=True),
    'abbasid': dict(depth=13.0, rows=3, spacing=5.0, col='col_abbasid', arch='arch_abbasid',
                    roof_z=8.4, roof_t=0.6, roof_mat='timber_dark', wall_h=9.4, wall_t=1.6,
                    wall_mat='stone_abbasid', merlon=True),
}


def side_xy(side, line, u, w):
    if side == 'N':
        return (u, line - w)
    if side == 'S':
        return (u, line + w)
    if side == 'E':
        return (line - w, u)
    return (line + w, u)


ROT = {'N': 0.0, 'S': 0.0, 'E': math.pi / 2, 'W': math.pi / 2}


def side_box(m, side, line, ua, ub, wa, wb, z0, z1, mat, ton, toff, base=None):
    (xa, ya), (xb, yb) = side_xy(side, line, ua, wa), side_xy(side, line, ub, wb)
    m.boxr(min(xa, xb), max(xa, xb), min(ya, yb), max(ya, yb), z0, z1, mat, ton, toff, base)


def is_gate(side, line, u, half=2.6):
    x, y = side_xy(side, line, u, 0)
    r = math.hypot(x, y)
    if r < 1:
        return False
    ang = math.degrees(math.atan2(y, x)) % 360
    for g in ROUTE_ANGLES:
        dang = min(abs(ang - g), 360 - abs(ang - g))
        if math.radians(dang) * r < half:
            return True
    return False


def wall_segment(key_, side, line, a0, a1, h, t, mat, t0, t1, off0=NEVER, off1=NEVER,
                 chunk=3.0, gates=True, merlons=None):
    m = mb(key_)
    n = max(1, int(round((a1 - a0) / chunk)))
    for i in range(n):
        ua, ub = lerp(a0, a1, i / n), lerp(a0, a1, (i + 1) / n)
        uc = (ua + ub) / 2
        if gates and is_gate(side, line, uc):
            continue
        f = (i + 0.5) / n
        ton = lerp(t0, t1, f)
        toff = NEVER if off0 >= NEVER else lerp(off0, off1, f)
        side_box(m, side, line, ua, ub, -t, 0.0, 0.0, h, mat, ton, toff, 0.0)
        if merlons:
            k = max(1, int((ub - ua) / 1.9))
            for q in range(k):
                uq = lerp(ua, ub, (q + 0.5) / k)
                x, y = side_xy(side, line, uq, -t * 0.5)
                pts(merlons, 'merlon').append(rec(x, y, h, ROT[side], (1, t / 0.6, 1), ton + 10, toff))


def arcade_segment(key_, side, line, a0, a1, st, t0, t1, off0=NEVER, off1=NEVER,
                   wall=False, ottoman=None, lanterns=False, reverse=False):
    """One side of a courtyard arcade (walls are built separately): rows of columns, an arched
    face toward the courtyard and a roof. `ottoman` = (t_on, t_on_end) adds
    the domed renewal: pointed arches replace round ones bay by bay, and a
    dome rises over every bay."""
    S = STYLE[st]
    L = a1 - a0
    nb = max(1, int(round(L / S['spacing'])))
    sp = L / nb
    m = mb(key_)

    def tt(u, lag=0.0):
        f = clamp01((u - a0) / L)
        f = 1.0 - f if reverse else f
        ton = lerp(t0, t1, f) + lag
        toff = NEVER if off0 >= NEVER else lerp(off0, off1, f) + lag * 0.3
        return ton, toff

    def to(u, lag=0.0):
        f = clamp01((u - a0) / L)
        return lerp(ottoman[0], ottoman[1], f) + lag

    rows = S['rows']
    for k in range(1, rows + 1):
        w = S['depth'] * k / rows
        for i in range(nb + 1):
            u = a0 + i * sp
            x, y = side_xy(side, line, u, w)
            ton, toff = tt(u, 4 + k * 2)
            pts(key_ + '_Cols', S['col']).append(rec(x, y, 0.0, ROT[side], (1, 1, 1), ton, toff))
    if S['arch']:
        for i in range(nb):
            u = a0 + (i + 0.5) * sp
            x, y = side_xy(side, line, u, S['depth'])
            ton, toff = tt(u, 12)
            if ottoman:
                toff = to(u)
            pts(key_ + '_Arches', S['arch']).append(rec(x, y, 0.0, ROT[side], (sp / S['spacing'], 1, 1), ton, toff))
            if ottoman:
                pts(key_ + '_OttArches', 'arch_ottoman').append(
                    rec(x, y, 0.0, ROT[side], (sp / 5.0, 1, 1), to(u, 2), off0 if off0 < NEVER else NEVER))
    # roof in chunks of two bays
    rz, rt = S['roof_z'], S['roof_t']
    nchunk = max(1, nb // 2)
    for i in range(nchunk):
        ua, ub = lerp(a0, a1, i / nchunk), lerp(a0, a1, (i + 1) / nchunk)
        ton, toff = tt((ua + ub) / 2, 18)
        side_box(m, side, line, ua, ub, 0.0, S['depth'] + 0.5, rz, rz + rt, S['roof_mat'], ton, toff, rz)
    if ottoman or lanterns:
        bands = rows
        for k in range(bands):
            w = S['depth'] * (k + 0.5) / bands
            for i in range(nb):
                u = a0 + (i + 0.5) * sp
                x, y = side_xy(side, line, u, w)
                if ottoman:
                    s = min(sp, S['depth'] / bands) * 0.43 / 2.0
                    pts(key_ + '_Domes', 'dome_ottoman').append(
                        rec(x, y, rz + rt, 0.0, (s, s, s), to(u, 6 + k * 3)))
                    pts(key_ + '_Lanterns', 'lantern').append(
                        rec(x, y, rz, 0.0, (1, 1, 1), to(u, 10)))
    if ottoman:
        # courtyard-facing fixtures added in the modern era, column by column
        for i in range(nb + 1):
            u = a0 + i * sp
            x, y = side_xy(side, line, u, S['depth'] - 0.42)
            pts('Column_Fixtures', 'fixture').append(rec(x, y, 3.2, ROT[side], (1, 1, 1),
                                                         F(20.3) + (i % 20) * 1.5))


def build_wall_rect(key_, rect, h, t, mat, t0, t1, off0=NEVER, off1=NEVER, gates=True):
    x0, x1, y0, y1 = rect
    seq = [('N', y1, x0 - t, x1 + t), ('E', x1, y1, y0), ('S', y0, x1 + t, x0 - t), ('W', x0, y0, y1)]
    per = [abs(b - a) for (_, _, a, b) in seq]
    tot = sum(per)
    acc = 0.0
    for (side, line, a, b), p in zip(seq, per):
        fa, fb = acc / tot, (acc + p) / tot
        acc += p
        lo, hi = min(a, b), max(a, b)
        ta, tb = lerp(t0, t1, fa), lerp(t0, t1, fb)
        oa = off0 if off0 >= NEVER else lerp(off0, off1, fa)
        ob = off1 if off0 >= NEVER else lerp(off0, off1, fb)
        if a > b:
            ta, tb = tb, ta
            oa, ob = ob, oa
        wall_segment(key_, side, line, lo, hi, h, t, mat, ta, tb, oa, ob, gates=gates)


def build_historic():
    # ---- Umar, c. 638: low boundary wall around the open courtyard -------
    build_wall_rect('Wall_Umar', (-30, 30, -34, 34), 1.6, 0.7, 'mudbrick',
                    F(T['umar'][0]), F(T['umar'][1]), F(8.4), F(9.0))
    # ---- Uthman, c. 647: wider wall and first shaded colonnades ----------
    build_wall_rect('Wall_Uthman', (-38, 38, -44, 44), 2.0, 0.8, 'mudbrick',
                    F(T['uthman_wall'][0]), F(T['uthman_wall'][1]), F(10.3), F(11.0))
    a, b = F(T['uthman_cols'][0]), F(T['uthman_cols'][1])
    oa, ob = F(10.2), F(10.9)
    for side, line, u0, u1 in (('N', 44, -38, 38), ('E', 38, -39.2, 39.2), ('S', -44, -38, 38), ('W', -38, -39.2, 39.2)):
        arcade_segment('Col_Uthman', side, line, u0, u1, 'timber', a, b, oa, ob, wall=False)
    # ---- Ibn al-Zubayr, c. 684 -------------------------------------------
    build_wall_rect('Wall_Zubayr', (-44, 44, -52, 52), 2.4, 0.9, 'mudbrick',
                    F(T['zubayr_wall'][0]), F(T['zubayr_wall'][1]), F(12.8), F(13.0))
    a, b = F(T['zubayr_cols'][0]), F(T['zubayr_cols'][1])
    for side, line, u0, u1 in (('N', 52, -44, 44), ('E', 44, -47.2, 47.2), ('S', -52, -44, 44), ('W', -44, -47.2, 47.2)):
        # timber supports are replaced by the Umayyad stone arcade, section by section
        arcade_segment('Col_Zubayr', side, line, u0, u1, 'timber', a, b, F(12.5), F(13.9), wall=False)

    # ---- Umayyad, c. 692-715: raised enclosure, stone arcades ------------
    w0, w1 = F(T['umayyad_wall'][0]), F(T['umayyad_wall'][1])
    g0, g1 = F(T['umayyad_arcade'][0]), F(T['umayyad_arcade'][1])
    mans_off = (F(14.8), F(15.5))
    mahdi_off = (F(15.9), F(16.5))
    d = STYLE['umayyad']['depth']
    spans = [('N', 52, -44, 44, mans_off, (0, 0)), ('E', 44, -43, 43, mahdi_off, (d, d)),
             ('S', -52, -44, 44, mahdi_off, (0, 0)), ('W', -44, -43, 43, mans_off, (d, d))]
    for idx, (side, line, u0, u1, off, ext) in enumerate(spans):
        ta = lerp(g0, g1, idx / 4)
        tb = lerp(g0, g1, (idx + 1) / 4)
        arcade_segment('Umayyad', side, line, u0, u1, 'umayyad', ta, tb, off[0], off[1],
                       wall=False)
        wall_segment('Umayyad_Wall', side, line, u0 - ext[0] - 1.4, u1 + ext[1] + 1.4, 7.6, 1.4,
                     'stone_warm', w0 + (w1 - w0) * idx / 4, w0 + (w1 - w0) * (idx + 1) / 4,
                     off[0], off[1], merlons='Umayyad_Merlons')

    # ---- Abbasid: al-Mansur 754 (north and west), al-Mahdi 775-785 -------
    m0, m1 = F(T['mansur'][0]), F(T['mansur'][1])
    h0, h1 = F(T['mahdi'][0]), F(T['mahdi'][1])
    o0, o1 = F(T['ottoman_arches'][0]), F(T['ottoman_arches'][1])
    D = H_DEPTH
    x0, x1, y0, y1 = H_RECT

    def abb(side, line, u0, u1, ta, tb, off=(NEVER, NEVER), ext=(0, 0), ott=None, rev=False):
        arcade_segment('Abbasid', side, line, u0, u1, 'abbasid', ta, tb, off[0], off[1],
                       wall=False, ottoman=ott, reverse=rev)
        wall_segment('Abbasid_Wall', side, line, u0 - ext[0] - 1.6, u1 + ext[1] + 1.6, 9.4, 1.6,
                     'stone_abbasid', ta if not rev else tb, tb if not rev else ta, off[0], off[1],
                     merlons='Abbasid_Merlons')
    # al-Mansur: new north and west sides (kept to the end), temporary links
    abb('N', y1, x0, 44, m0, lerp(m0, m1, 0.5), ott=(o0, lerp(o0, o1, 0.45)))
    abb('W', x0, -52 + D, y1 - D, lerp(m0, m1, 0.3), m1, ext=(D, D), ott=(lerp(o0, o1, 0.6), o1), rev=True)
    abb('S', -52, x0, -44, lerp(m0, m1, 0.6), m1, off=mahdi_off)
    abb('E', 44, 43, y1 - D, lerp(m0, m1, 0.5), m1, off=mahdi_off, ext=(0, D))
    # al-Mahdi: the courtyard is regularised around the Kaaba
    abb('N', y1, 44, x1, h0, lerp(h0, h1, 0.15), ott=(lerp(o0, o1, 0.45), lerp(o0, o1, 0.5)))
    abb('E', x1, y0 + D, y1 - D, lerp(h0, h1, 0.1), lerp(h0, h1, 0.55), ext=(D, D),
        ott=(lerp(o0, o1, 0.5), lerp(o0, o1, 0.75)), rev=True)
    abb('S', y0, x0, x1, lerp(h0, h1, 0.4), h1, ott=(lerp(o0, o1, 0.75), o1), rev=True)
    abb('W', x0, y0 + D, -52 + D, lerp(h0, h1, 0.7), h1, ext=(D, 0), ott=(lerp(o0, o1, 0.55), lerp(o0, o1, 0.6)), rev=True)

    # ---- minarets --------------------------------------------------------
    corners = [(x0 - 0.8, y1 + 0.8), (x1 + 0.8, y1 + 0.8), (x1 + 0.8, y0 - 0.8), (x0 - 0.8, y0 - 0.8)]
    a0_, a1_ = F(T['abbasid_minarets'][0]), F(T['abbasid_minarets'][1])
    oa0, oa1 = F(T['ottoman_minarets'][0]), F(T['ottoman_minarets'][1])
    for i, (x, y) in enumerate(corners + [(x0 - 0.8, 0.0)]):
        minaret('Minarets_Abbasid', x, y, 'abbasid', 28.0, lerp(a0_, a1_, i / 5), lerp(oa0, oa1, i / 7))
    for i, (x, y) in enumerate(corners + [(x0 - 0.8, 0.0), (0.0, y1 + 0.8), (-2.0, y0 - 0.8)]):
        minaret('Minarets_Ottoman', x, y, 'ottoman', 44.0, lerp(oa0, oa1, i / 7) + 8,
                lerp(F(21.0), F(21.8), i / 7))


def minaret(key_, x, y, style, H, ton, toff=NEVER):
    m = mb(key_)
    if style == 'abbasid':
        m.box(x, y, 0, 4.2, 4.2, H * 0.62, 'stone_abbasid', ton, toff, 0.0)
        m.box(x, y, H * 0.62, 5.6, 5.6, 0.6, 'timber_dark', ton, toff, 0.0)
        m.box(x, y, H * 0.62 + 0.6, 3.0, 3.0, H * 0.25, 'stone_abbasid', ton, toff, 0.0)
        m.dome(x, y, H * 0.87 + 0.6, 1.6, 10, 4, 'plaster_white', ton, toff, 0.0, hs=1.4)
    elif style == 'ottoman':
        m.box(x, y, 0, 5.0, 5.0, 9.0, 'stone_ottoman', ton, toff, 0.0)
        m.cyl(x, y, 9.0, H * 0.78, 1.7, 1.45, 12, 'stone_ottoman', ton, toff, 0.0)
        for zz in (H * 0.45, H * 0.66):
            m.cyl(x, y, zz - 0.4, zz, 1.6, 2.5, 12, 'minaret_light', ton, toff, 0.0, smooth=False)
            m.cyl(x, y, zz, zz + 0.9, 2.5, 2.5, 12, 'stone_ottoman', ton, toff, 0.0, smooth=False)
        m.cyl(x, y, H * 0.78, H, 1.6, 0.02, 12, 'plaster_white', ton, toff, 0.0)
    else:   # modern Saudi: square base, octagonal and round stages, light bands
        m.box(x, y, 0, 7.4, 7.4, H * 0.32, 'modern_marble', ton, toff, 0.0)
        m.box(x, y, H * 0.32, 8.4, 8.4, 1.2, 'modern_marble', ton, toff, 0.0)
        m.cyl(x, y, H * 0.32 + 1.2, H * 0.56, 3.9, 3.6, 8, 'modern_marble', ton, toff, 0.0,
              smooth=False, rot=math.pi / 8)
        m.cyl(x, y, H * 0.56, H * 0.575, 3.6, 4.8, 16, 'minaret_light', ton, toff, 0.0, smooth=False)
        m.cyl(x, y, H * 0.575, H * 0.59, 4.8, 4.8, 16, 'modern_marble', ton, toff, 0.0, smooth=False)
        m.cyl(x, y, H * 0.59, H * 0.78, 3.0, 2.8, 16, 'modern_marble', ton, toff, 0.0)
        m.cyl(x, y, H * 0.78, H * 0.795, 2.8, 3.9, 16, 'minaret_light', ton, toff, 0.0, smooth=False)
        m.cyl(x, y, H * 0.795, H * 0.81, 3.9, 3.9, 16, 'modern_marble', ton, toff, 0.0, smooth=False)
        m.cyl(x, y, H * 0.81, H * 0.9, 2.3, 2.1, 16, 'modern_marble', ton, toff, 0.0)
        m.dome(x, y, H * 0.9, 2.3, 16, 6, 'gold', ton, toff, 0.0, hs=1.5)
        m.cyl(x, y, H * 0.9 + 3.4, H, 0.25, 0.02, 8, 'gold', ton, toff, 0.0)


# =============================================================================
# 11  SAUDI EXPANSIONS AND INFRASTRUCTURE
# =============================================================================

def t_angle(x, y, t0, t1, start=-math.pi / 2):
    a = (math.atan2(y, x) - start) % (2 * math.pi)
    return lerp(t0, t1, a / (2 * math.pi))


def facade(key_pier, key_arch, pier, arch, x0, y0, x1, y1, span, levels, lvl_h, tfun, out_sign,
           pier_h, depth_off=0.0):
    """Arched facade between (x0,y0) and (x1,y1), several storeys high."""
    L = math.dist((x0, y0), (x1, y1))
    n = max(1, int(round(L / span)))
    sp = L / n
    dx, dy = (x1 - x0) / L, (y1 - y0) / L
    nx, ny = -dy * out_sign, dx * out_sign
    rot = math.atan2(dy, dx)
    for lv in range(levels):
        z = lv * lvl_h
        for i in range(n + 1):
            u = i * sp
            x, y = x0 + dx * u + nx * depth_off, y0 + dy * u + ny * depth_off
            ton = tfun(x, y) + lv * 6
            pts(key_pier, pier).append(rec(x, y, z, rot, (1, 1, 1), ton))
            if i < n:
                xc, yc = x + dx * sp / 2, y + dy * sp / 2
                pts(key_arch, arch).append(rec(xc, yc, z + pier_h - 0.0, rot, (sp / span, 1, 1), ton + 4))


def building_ring(key_, outer, inner, height, levels, tfun, mat_core='interior_glow',
                  roof_mat='saudi_stone', inset=2.0):
    """A multi-level hall ring between `outer` and `inner` rectangles."""
    m = mb(key_)
    ox0, ox1, oy0, oy1 = outer
    ix0, ix1, iy0, iy1 = inner
    parts = [(ox0, ox1, iy1, oy1), (ox0, ox1, oy0, iy0), (ix1, ox1, iy0, iy1), (ox0, ix0, iy0, iy1)]
    for (a0, a1, b0, b1) in parts:
        horiz = (a1 - a0) > (b1 - b0)
        n = max(1, int((a1 - a0 if horiz else b1 - b0) / 24.0))
        for i in range(n):
            if horiz:
                c0, c1, d0, d1 = lerp(a0, a1, i / n), lerp(a0, a1, (i + 1) / n), b0, b1
            else:
                c0, c1, d0, d1 = a0, a1, lerp(b0, b1, i / n), lerp(b0, b1, (i + 1) / n)
            cx, cy = (c0 + c1) / 2, (d0 + d1) / 2
            t = tfun(cx, cy)
            # interior volume (lit at night), slabs, roof
            m.boxr(max(c0, ox0 + inset), min(c1, ox1 - inset), max(d0, oy0 + inset), min(d1, oy1 - inset),
                   0, height - 0.6, mat_core, t, base=0.0)
            for lv in range(1, levels):
                m.boxr(c0, c1, d0, d1, lv * height / levels - 0.6, lv * height / levels, roof_mat,
                       t + 3, base=lv * height / levels - 0.6)
            m.boxr(c0, c1, d0, d1, height - 0.6, height + 0.4, roof_mat, t + 10, base=height - 0.6)
    # parapet with a discreet LED line
    for (x0, x1, y0, y1) in ((ox0, ox1, oy1 - 1, oy1), (ox0, ox1, oy0, oy0 + 1), (ox1 - 1, ox1, oy0, oy1),
                             (ox0, ox0 + 1, oy0, oy1)):
        n = max(1, int(max(x1 - x0, y1 - y0) / 24))
        for i in range(n):
            if x1 - x0 > y1 - y0:
                a, b = lerp(x0, x1, i / n), lerp(x0, x1, (i + 1) / n)
                t = tfun((a + b) / 2, (y0 + y1) / 2) + 12
                m.boxr(a, b, y0, y1, height + 0.4, height + 1.6, roof_mat, t, base=height + 0.4)
                m.boxr(a, b, y0 - 0.05, y1 + 0.05, height + 1.6, height + 1.75, 'led_strip', t, base=height + 1.6)
            else:
                a, b = lerp(y0, y1, i / n), lerp(y0, y1, (i + 1) / n)
                t = tfun((x0 + x1) / 2, (a + b) / 2) + 12
                m.boxr(x0, x1, a, b, height + 0.4, height + 1.6, roof_mat, t, base=height + 0.4)
                m.boxr(x0 - 0.05, x1 + 0.05, a, b, height + 1.6, height + 1.75, 'led_strip', t, base=height + 1.6)


def solid_block(key_, rect, height, levels, tfun, roof_mat='modern_marble', inset=2.0, n_div=24.0,
                z0=0.0):
    m = mb(key_)
    x0, x1, y0, y1 = rect
    nx = max(1, int((x1 - x0) / n_div))
    ny = max(1, int((y1 - y0) / n_div))
    for i in range(nx):
        for j in range(ny):
            a, b = lerp(x0, x1, i / nx), lerp(x0, x1, (i + 1) / nx)
            c, d = lerp(y0, y1, j / ny), lerp(y0, y1, (j + 1) / ny)
            t = tfun((a + b) / 2, (c + d) / 2)
            m.boxr(max(a, x0 + inset), min(b, x1 - inset), max(c, y0 + inset), min(d, y1 - inset),
                   z0, z0 + height - 0.6, 'interior_glow', t, base=z0)
            for lv in range(1, levels):
                zz = z0 + lv * height / levels
                m.boxr(a, b, c, d, zz - 0.6, zz, roof_mat, t + 3, base=zz - 0.6)
            m.boxr(a, b, c, d, z0 + height - 0.6, z0 + height + 0.4, roof_mat, t + 10, base=z0 + height - 0.6)


def parapet(key_, rect, z, tfun, mat='modern_marble'):
    m = mb(key_)
    x0, x1, y0, y1 = rect
    for (a0, a1, b0, b1) in ((x0, x1, y1 - 1, y1), (x0, x1, y0, y0 + 1), (x1 - 1, x1, y0, y1), (x0, x0 + 1, y0, y1)):
        t = tfun((a0 + a1) / 2, (b0 + b1) / 2) + 14
        m.boxr(a0, a1, b0, b1, z, z + 1.2, mat, t, base=z)
        m.boxr(a0 - 0.05, a1 + 0.05, b0 - 0.05, b1 + 0.05, z + 1.2, z + 1.35, 'led_strip', t, base=z + 1.2)


def slab_area(key_, rect, tfun, mat='marble_floor', tile=30.0, z1=0.15):
    m = mb(key_)
    x0, x1, y0, y1 = rect
    nx, ny = max(1, int((x1 - x0) / tile)), max(1, int((y1 - y0) / tile))
    for i in range(nx):
        for j in range(ny):
            a, b = lerp(x0, x1, i / nx), lerp(x0, x1, (i + 1) / nx)
            c, d = lerp(y0, y1, j / ny), lerp(y0, y1, (j + 1) / ny)
            m.boxr(a, b, c, d, 0.0, z1, mat, tfun((a + b) / 2, (c + d) / 2), base=0.0)


def gate_portal(key_, cx, cy, rot, width, height, depth, t):
    """A tall gateway: solid frame with a deep arched recess that glows at night."""
    m = mb(key_)
    c, s = math.cos(rot), math.sin(rot)

    def P(u, v):
        return (cx + u * c - v * s, cy + u * s + v * c)
    for u in (-width / 2 + 2.5, width / 2 - 2.5):
        x, y = P(u, 0)
        m.box(x, y, 0, 5.0, depth, height, 'modern_marble', t, rot=rot, base=0.0)
    x, y = P(0, 0)
    m.box(x, y, height * 0.72, width, depth, height * 0.28, 'modern_marble', t + 4, rot=rot, base=height * 0.72)
    x, y = P(0, depth * 0.3)
    m.box(x, y, 0, width - 5.0, depth * 0.4, height * 0.72, 'interior_glow', t, rot=rot, base=0.0)
    m.arch_panel(*P(0, -depth * 0.45), rot, width - 5.0, height * 0.45, height * 0.72, 0.8, 0.0, 2.0,
                 'modern_marble', t + 6, base=height * 0.45)
    x, y = P(0, 0)
    m.box(x, y, height, width + 2, depth + 1, 1.4, 'modern_marble', t + 8, rot=rot, base=height)
    m.box(x, y, height + 1.4, width + 2.1, depth + 1.1, 0.15, 'led_strip', t + 8, rot=rot, base=height + 1.4)


def ramp_bridge(key_, x, y0, y1, z1, width, t):
    m = mb(key_)
    w = width / 2
    p = [(x - w, y0, 0), (x + w, y0, 0), (x + w, y1, z1 - 1.2), (x - w, y1, z1 - 1.2),
         (x - w, y0, 1.2), (x + w, y0, 1.2), (x + w, y1, z1), (x - w, y1, z1)]
    m.hexa(p, 'concrete', t, base=0.0)
    for k in range(1, 6):
        yy = lerp(y0, y1, k / 6)
        zz = lerp(0, z1, k / 6) - 1.2
        m.box(x, yy, 0, 2.0, 2.0, max(0.5, zz), 'concrete', t, base=0.0)
    for side in (-1, 1):
        q = [(x + side * w - 0.15, y0, 1.2), (x + side * w + 0.15, y0, 1.2), (x + side * w + 0.15, y1, z1),
             (x + side * w - 0.15, y1, z1), (x + side * w - 0.15, y0, 2.3), (x + side * w + 0.15, y0, 2.3),
             (x + side * w + 0.15, y1, z1 + 1.1), (x + side * w - 0.15, y1, z1 + 1.1)]
        m.hexa(q, 'led_strip', t + 6, base=0.0)


def road(key_, p0, p1, width, t):
    """Asphalt road, kept only where the ground is the flat valley floor."""
    m = mb(key_)
    L = math.dist(p0, p1)
    n = max(1, int(L / 25))
    rot = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    for i in range(n):
        f = (i + 0.5) / n
        x, y = lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f)
        if terrain_h(x, y) > 0.3:
            continue
        m.box(x, y, 0.0, L / n + 0.3, width, 0.07, 'asphalt', t + f * 20, rot=rot, base=0.0)


def lamp_grid(key_, rect, spacing, z, t, proto_='plaza_lamp'):
    x0, x1, y0, y1 = rect
    nx, ny = max(1, int((x1 - x0) / spacing)), max(1, int((y1 - y0) / spacing))
    for i in range(nx + 1):
        for j in range(ny + 1):
            x, y = lerp(x0 + 4, x1 - 4, i / nx), lerp(y0 + 4, y1 - 4, j / ny)
            pts(key_, proto_).append(rec(x, y, z, 0.0, (1, 1, 1), t + (i + j) % 9))


def split_tri(a, b, c, maxlen):
    """Split a triangle until no edge is longer than maxlen (so long roof
    and plaza slivers do not pop in at once during the reveal)."""
    out, stack = [], [(a, b, c)]
    while stack:
        a, b, c = stack.pop()
        e = [(math.dist(a, b), 0), (math.dist(b, c), 1), (math.dist(c, a), 2)]
        L, k = max(e)
        if L <= maxlen:
            out.append((a, b, c))
            continue
        if k == 0:
            m_ = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            stack += [(a, m_, c), (m_, b, c)]
        elif k == 1:
            m_ = ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2)
            stack += [(a, b, m_), (a, m_, c)]
        else:
            m_ = ((c[0] + a[0]) / 2, (c[1] + a[1]) / 2)
            stack += [(a, b, m_), (m_, b, c)]
    return out


def poly_triangles(poly, holes=(), maxlen=18.0):
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    loops = [ccw(poly)] + [list(reversed(ccw(h))) for h in holes]
    flat = [q for lp in loops for q in lp]
    tris = []
    for tri in tessellate_polygon([[Vector((x, y, 0.0)) for (x, y) in lp] for lp in loops]):
        a, b, c = (flat[i] for i in tri)
        if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0:
            b, c = c, b
        tris += split_tri(a, b, c, maxlen)
    return tris


def poly_building(key_, poly, height, levels, tfun, holes=(), wall_mat='interior_glow',
                  roof_mat='saudi_stone', band_mat=None, facade_style=None, z0=0.0,
                  seg=24.0, led=True, toff=NEVER, hole_facade=False, hole_toff=None, outer_trim=True):
    """A multi-level hall on a real footprint: a lit interior wall on every
    edge, a stone band at each floor, an arcaded facade (instanced piers and
    arches), a parapet with a discreet LED line and a triangulated roof.
    `poly` is counter-clockwise; `holes` are inner courtyards (any winding)."""
    m = mb(key_)
    band_mat = band_mat or roof_mat
    lvl_h = height / levels
    loops = [ccw(poly)] + [list(reversed(ccw(h))) for h in holes]   # holes clockwise
    for li, loop in enumerate(loops):
        n = len(loop)
        for i in range(n):
            (xa, ya), (xb, yb) = loop[i], loop[(i + 1) % n]
            L = math.hypot(xb - xa, yb - ya)
            if L < 0.05:
                continue
            dx, dy = (xb - xa) / L, (yb - ya) / L
            nx, ny = dy, -dx                       # outward normal
            rot = math.atan2(dy, dx)
            k = max(1, int(L / seg + 0.5))
            e_off = hole_toff if (li > 0 and hole_toff is not None) else toff
            trim = outer_trim or li > 0
            for s in range(k):
                u0, u1 = L * s / k, L * (s + 1) / k
                cx, cy = xa + dx * (u0 + u1) / 2, ya + dy * (u0 + u1) / 2
                t = tfun(cx, cy)
                w = u1 - u0 + 0.6
                m.box(cx - nx * 0.9, cy - ny * 0.9, z0, w, 0.8, height - 0.6, wall_mat, t, e_off,
                      base=z0, rot=rot)
                if not trim:
                    continue
                for lv in range(1, levels):
                    zz = z0 + lv * lvl_h
                    m.box(cx, cy, zz - 0.7, w, 1.8, 0.7, band_mat, t + 3, e_off, base=zz - 0.7, rot=rot)
                m.box(cx, cy, z0 + height - 0.6, w, 2.2, 2.0, band_mat, t + 10, e_off,
                      base=z0 + height - 0.6, rot=rot)
                if led:
                    m.box(cx + nx * 1.1, cy + ny * 1.1, z0 + height + 1.0, w, 0.12, 0.18, 'led_strip',
                          t + 12, e_off, base=z0 + height + 1.0, rot=rot)
            if facade_style and ((li == 0 and outer_trim) or (li > 0 and hole_facade)) \
                    and L >= facade_style[2] * 0.9:
                pier, arch, span, pier_h = facade_style
                tag = '' if li == 0 else '_In'
                facade(key_ + tag + '_Piers', key_ + tag + '_Arches', pier, arch, xa, ya, xb, yb, span,
                       levels, lvl_h, tfun, -1, pier_h, depth_off=0.2)
    # the hall volume under the roof, built as solid prisms that rise from the
    # ground (so the building grows as massing, never as a floating lid)
    zr1 = z0 + height + 0.3
    for (a, b, c) in poly_triangles(poly, holes, 22.0):
        cx, cy = (a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3
        t = tfun(cx, cy) + 4
        vs = [(q[0], q[1], z0) for q in (a, b, c)] + [(q[0], q[1], zr1) for q in (a, b, c)]
        m.add(vs, [(0, 2, 1), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], wall_mat, t, toff, base=z0)
        m.add([(q[0], q[1], zr1) for q in (a, b, c)], [(0, 1, 2)], roof_mat, t, toff, base=z0)


def poly_slab(key_, poly, tfun, mat='marble_floor', z1=0.15, holes=()):
    m = mb(key_)
    for (a, b, c) in poly_triangles(poly, holes, 14.0):
        cx, cy = (a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3
        m.add([(q[0], q[1], 0.0) for q in (a, b, c)] + [(q[0], q[1], z1) for q in (a, b, c)],
              [(0, 2, 1), (3, 4, 5)], mat, tfun(cx, cy), base=0.0)


def lamps_in(key_, poly, spacing, z, t, proto_='plaza_lamp', avoid=()):
    x0, x1, y0, y1 = poly_bbox(poly)
    y = y0 + spacing / 2
    k = 0
    while y < y1:
        x = x0 + spacing / 2
        while x < x1:
            if in_poly(x, y, poly) and not any(in_zone(x, y, a, 6) for a in avoid):
                pts(key_, proto_).append(rec(x, y, z, 0.0, (1, 1, 1), t + k % 9))
                k += 1
            x += spacing
        y += spacing


def build_clock_tower(t0, t1):
    """Abraj al-Bait: podium, six hotel towers and the clock tower (massing
    only; no inscriptions). Shown because it frames today's view; it is not
    part of the mosque."""
    m = mb('City_ClockTower')
    rot = CLOCK_ROT

    def B(u, v, z0, su, sv, sz, mat, t, base=None):
        x, y = clock_xy(u, v)
        m.box(x, y, z0, su, sv, sz, mat, t, base=z0 if base is None else base, rot=rot)
    B(0, -7.5, 0, 240, 155, 46, 'clock_stone', t0)
    B(0, -7.5, 46, 236, 151, 1.2, 'modern_marble', t0 + 6)
    for (u, v, h, w) in ((-82, 28, 262, 46), (82, 28, 262, 46), (-92, -50, 238, 40), (-30, -58, 232, 38),
                         (30, -58, 232, 38), (92, -50, 238, 40)):
        tt = lerp(t0, t1, 0.15 + 0.5 * (abs(u) / 100.0))
        B(u, v, 46, w, w * 0.92, h - 46 - 14, 'clock_stone', tt, base=46)
        B(u, v, h - 14, w * 0.8, w * 0.72, 10, 'clock_stone', tt + 8, base=46)
        B(u, v, h - 4, w * 0.5, w * 0.45, 4, 'modern_marble', tt + 10, base=46)
    # the clock tower: setback shaft, clock stage, crown and spire
    tc = lerp(t0, t1, 0.35)
    for (z0, z1, w) in ((46, 220, 66), (220, 330, 58), (330, 378, 52)):
        B(0, 30, z0, w, w, z1 - z0, 'clock_stone', tc, base=46)
    B(0, 30, 378, 58, 58, 6, 'modern_marble', tc + 6, base=46)
    B(0, 30, 384, 46, 46, 50, 'modern_marble', tc + 8, base=46)
    cx, cy = clock_xy(0, 30)
    for k in range(4):                                  # four plain clock faces
        fa = CLOCK_ROT + k * math.pi / 2
        clock_face(m, (cx + math.cos(fa) * 23.0, cy + math.sin(fa) * 23.0, 409.0), fa, tc + 12)
    B(0, 30, 434, 50, 50, 4, 'modern_marble', tc + 14, base=46)
    m.cyl(cx, cy, 438, 470, 22, 15, 8, 'modern_marble', tc + 16, base=46, smooth=False,
          rot=CLOCK_ROT + math.pi / 8)
    m.cyl(cx, cy, 470, 474, 16, 16, 8, 'minaret_light', tc + 16, base=46, smooth=False,
          rot=CLOCK_ROT + math.pi / 8)
    m.cyl(cx, cy, 474, 520, 14, 6, 8, 'modern_marble', tc + 18, base=46, smooth=False,
          rot=CLOCK_ROT + math.pi / 8)
    m.dome(cx, cy, 520, 6.0, 16, 6, 'gold', tc + 20, base=46, hs=1.6)
    m.cyl(cx, cy, 529, 601, 1.6, 0.25, 8, 'gold', tc + 22, base=46)


def clock_face(m, centre, fa, t, R=20.0, seg=48):
    """A plain round dial (lit at night) with two hands; no numerals or text."""
    nx, ny = math.cos(fa), math.sin(fa)
    tx, ty = -ny, nx

    def P(u, w, d):            # u along the facade, w up, d outward
        return (centre[0] + tx * u + nx * d, centre[1] + ty * u + ny * d, centre[2] + w)
    vs = [P(R * math.cos(2 * math.pi * i / seg), R * math.sin(2 * math.pi * i / seg), d)
          for d in (0.0, 0.6) for i in range(seg)]
    faces = [tuple(range(seg)), tuple(range(2 * seg - 1, seg - 1, -1))]
    faces += [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)]
    m.add(vs, faces, 'clock_face', t, base=46.0)
    for (L, w, ang) in ((15.0, 1.2, 0.55), (10.0, 1.8, 2.35)):
        du, dw = math.sin(ang), math.cos(ang)
        pu, pw = -dw, du
        q = [(pu * s * w / 2 + du * l, pw * s * w / 2 + dw * l) for (s, l) in ((-1, -1.5), (1, -1.5), (1, L), (-1, L))]
        hv = [P(u, wv, d) for d in (0.7, 1.0) for (u, wv) in q]
        m.hexa(hv, 'clock_hand', t + 2, base=46.0)


def build_mataf_expansion():
    """The Mataf expansion (2013-2016): the historic rectangular arcades give
    way (see RETIRE_AT_MATAF) to multi-level halls that reach the edge of
    today's open courtyard, their inner face lined with tiers of arches; the
    Ottoman arcade is restored along the north, west and south of the court."""
    t0, t1 = F(T['mataf'][0]), F(T['mataf'][1])
    tm = lambda x, y: t_angle(x, y, t0 + 10, t1)
    poly_building('Mataf_Ring', COURT_HULL, 22.4, 2, tm, holes=[MATAF_HOLE],
                  roof_mat='saudi_stone', facade_style=('saudi_pier', 'saudi_arch', 6.0, 5.6),
                  hole_facade=True, seg=12.0, outer_trim=False)
    poly_slab('Paving_Court', MATAF_HOLE, lambda x, y: t0 + 4, z1=0.08)
    # restored Ottoman arcade just outside the courtyard edge: three rows of
    # columns, pointed arches facing the Kaaba, a domed roof over every bay
    S = STYLE['abbasid']
    depth, gap = PORTICO_DEPTH, -PORTICO_DEPTH
    m = mb('Portico_Restored')
    for (a, b) in PORTICO_EDGES:
        L = math.dist(a, b)
        dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        lx, ly = -dy, dx                         # into the courtyard (ccw outline)
        ang = math.atan2(dy, dx)
        nb = max(1, int(round(L / 5.0)))
        sp = L / nb

        def P(u, w):
            return (a[0] + dx * u + lx * w, a[1] + dy * u + ly * w)
        for i in range(nb + 1):
            for k in range(1, 4):
                x, y = P(i * sp, gap + depth * k / 3 - 0.4)
                pts('Portico_Cols', 'col_abbasid').append(rec(x, y, 0.0, ang, (1, 1, 1), tm(x, y) + 4 + k))
        for i in range(nb):
            x, y = P((i + 0.5) * sp, -0.4)
            pts('Portico_Arches', 'arch_ottoman').append(rec(x, y, 0.0, ang, (sp / 5.0, 1, 1), tm(x, y) + 10))
            for k in range(3):
                xd, yd = P((i + 0.5) * sp, gap + depth * (k + 0.5) / 3)
                sc_ = min(sp, depth / 3) * 0.43 / 2.0
                pts('Portico_Domes', 'dome_ottoman').append(
                    rec(xd, yd, S['roof_z'] + S['roof_t'], 0.0, (sc_, sc_, sc_), tm(xd, yd) + 16 + k * 2))
        cx, cy = P(L / 2, gap + depth / 2 - 0.25)
        m.box(cx, cy, S['roof_z'], L + 1.0, depth + 0.5, S['roof_t'], 'stone_ottoman', tm(cx, cy) + 12,
              rot=ang, base=S['roof_z'])


def build_carpets():
    """Rows of green prayer carpets on the roof terraces, laid across the
    direction of the Kaaba (no patterns or text)."""
    c0, c1 = F(T['carpets'][0]), F(T['carpets'][1])
    m = mb('Roof_Carpets')
    for (poly, z, avoid) in ((SAUDI1_POLY, 22.72, [COURT_HULL]),
                             (FAHD_POLY, 30.32, [rect_poly((-212, -178, -64, 64))]),
                             (COURT_HULL, 22.72, [MATAF_HOLE])):
        x0, x1, y0, y1 = poly_bbox(poly)
        step = 30.0
        y = y0 + step / 2
        while y < y1:
            x = x0 + step / 2
            while x < x1:
                ok = in_poly(x, y, poly) and dist_to_poly(x, y, poly) > 11
                if ok and not any(in_zone(x, y, a, 10) for a in avoid):
                    r = math.hypot(x, y)
                    rot = math.atan2(y, x) + math.pi / 2          # rows across the radius
                    ux, uy = math.cos(rot - math.pi / 2), math.sin(rot - math.pi / 2)
                    t = lerp(c0, c1, clamp01((r - 50) / 300.0))
                    for k in range(-4, 5):
                        cx, cy = x + ux * k * 2.6, y + uy * k * 2.6
                        m.box(cx, cy, z, 22.0, 1.15, 0.04, 'carpet', t + abs(k), rot=rot, base=z)
                x += step
            y += step


def build_saudi():
    # ---- early Saudi (1955-1973): lamps, the two-storey building on the real
    # footprint around the historic arcades, the Mas'a and the first minarets
    l0, l1 = F(T['saudi_lamps'][0]), F(T['saudi_lamps'][1])
    for i in range(16):
        a = 2 * math.pi * (i + 0.5) / 16
        pts('Lamps_Electric', 'lamp_post').append(
            rec(31 * math.cos(a), 33 * math.sin(a), 0.1, 0.0, (1, 1, 1), lerp(l0, l1, i / 16)))
    for (x, y) in ((-48, 0), (44, 0), (0, -64), (0, 62), (-45, 55), (40, 55), (-45, -62), (40, -62)):
        pts('Lamps_Electric', 'lamp_post').append(rec(x, y, 0.1, 0.0, (1, 1, 1), l1))

    r0, r1 = F(T['saudi_ring'][0]), F(T['saudi_ring'][1])
    tf = lambda x, y: t_angle(x, y, r0, r1)
    poly_building('Saudi_Ring', SAUDI1_POLY, 22.4, 2, tf, holes=[COURT_HULL],
                  facade_style=('saudi_pier', 'saudi_arch', 6.0, 5.6), hole_facade=True,
                  hole_toff=F(T['mataf'][0]))
    ma0, ma1 = F(T['masa'][0]), F(T['masa'][1])
    ys = [q[1] for q in MASA_POLY]
    tm = lambda x, y: lerp(ma0, ma1, clamp01((y - min(ys)) / (max(ys) - min(ys))))
    t_masa2 = F(25.0)
    poly_building('Masa', MASA_POLY, 22.4, 2, tm, facade_style=('saudi_pier', 'saudi_arch', 6.0, 5.6),
                  toff=t_masa2 + 6)
    s0, s1 = F(T['saudi_minarets'][0]), F(T['saudi_minarets'][1])
    early = MINARETS['abdulaziz'] + MINARETS['wings'] + MINARETS['safa'] + MINARETS['salam']
    for i, (x, y) in enumerate(early):
        minaret('Minarets_Saudi', x, y, 'saudi', 89.0, lerp(s0, s1, i / len(early)))
    (gx, gy), ga = edge_point(OSM_MAIN, 30, 0.5, 3.0)
    gate_portal('Saudi_Gates', gx, gy, ga, 34, 28, 6, lerp(s0, s1, 0.1))     # King Abdulaziz Gate
    (gx, gy), ga = edge_point(OSM_MAIN, 83, 0.5, 3.0)
    gate_portal('Saudi_Gates', gx, gy, ga, 30, 28, 6, lerp(s0, s1, 0.6))     # Al-Fath Gate
    p0, p1 = F(T['saudi_paving'][0]), F(T['saudi_paving'][1])
    poly_slab('Plazas_South', SOUTH_PLAZA, lambda x, y: lerp(p0, p1, 0.5) + abs(x) * 0.04)

    # ---- King Fahd (from 1988): the western wing, three domes, gate, minarets
    f0, f1 = F(T['fahd_wing'][0]), F(T['fahd_wing'][1])
    fx0, fx1, fy0, fy1 = poly_bbox(FAHD_POLY)
    tfx = lambda x, y: lerp(f0, f1, clamp01((fx1 - x) / (fx1 - fx0)))
    poly_building('Fahd_Wing', FAHD_POLY, 30.0, 3, tfx, roof_mat='modern_marble',
                  facade_style=('modern_pier', 'modern_arch', 8.0, 6.4))
    d0, d1 = F(T['fahd_domes'][0]), F(T['fahd_domes'][1])
    m = mb('Fahd_Domes')
    for i, y in enumerate((-48.0, 0.0, 48.0)):
        t = lerp(d0, d1, i / 3)
        m.cyl(-195, y, 30.3, 34.0, 11.0, 11.0, 32, 'modern_marble', t, base=30.3, smooth=False)
        m.cyl(-195, y, 34.0, 34.6, 11.6, 11.6, 32, 'led_strip', t, base=30.3, smooth=False)
        m.dome(-195, y, 34.6, 10.5, 32, 10, 'dome_bronze', t + 4, base=34.6)
        m.cyl(-195, y, 45.0, 49.0, 0.5, 0.05, 8, 'gold', t + 8, base=34.6)
    g0, g1 = F(T['fahd_gate'][0]), F(T['fahd_gate'][1])
    (gx, gy), ga = edge_point(OSM_MAIN, 5, 0.5, 4.0)
    gate_portal('Fahd_Gate', gx, gy, ga, 30, 38, 8, g0)                      # King Fahd Gate
    for i, (x, y) in enumerate(MINARETS['fahd']):
        minaret('Minarets_Fahd', x, y, 'saudi', 89.0, lerp(g0, g1, 0.3 + 0.2 * i))
    rnd = random.Random(5)
    for (x, y) in ((-140, -80), (-140, 70), (-235, -60), (-235, 40), (-140, -20), (-140, 25)):
        pts('Fahd_Escalators', 'escalator').append(rec(x, y, 30.3, 0.0 if abs(y) > 50 else math.pi / 2,
                                                       (1, 1, 1), F(24.0)))
    for i in range(6):
        for j in range(2):
            x = -160 + j * 8 if i % 2 else -225 - j * 8
            y = -85 + i * 32
            pts('Fahd_Vents', 'vent').append(rec(x, y, 30.3, 0.0, (1, 1, 1), F(24.1) + rnd.uniform(0, 6)))
    pl0, pl1 = F(T['fahd_plaza'][0]), F(T['fahd_plaza'][1])
    tp = lambda x, y: lerp(pl0, pl1, clamp01((-x - 100) / 220.0))
    poly_slab('Plazas_Fahd', WEST_PLAZA, tp)
    lamps_in('Lamps_Plaza', WEST_PLAZA, 28.0, 0.15, pl1, avoid=[FAHD_POLY])
    lamps_in('Lamps_Plaza', SOUTH_PLAZA, 28.0, 0.15, pl1, avoid=[OSM_MAIN, CLOCK_PODIUM])
    sv0, sv1 = F(T['fahd_services'][0]), F(T['fahd_services'][1])
    m = mb('Services_Fahd')
    for (x, y, sx, sy, h) in ((-420, -300, 70, 40, 14), (-380, -262, 30, 20, 9)):
        z0 = terrain_h(x, y)
        m.box(x, y, z0 - 1, sx, sy, h + 1, 'concrete', sv0, base=z0 - 1)
        if sx > 50:
            for i in range(4):
                for j in range(2):
                    pts('Cooling_Towers', 'cooling').append(
                        rec(x - 24 + i * 16, y - 9 + j * 18, z0 + h, 0.0, (1, 1, 1), sv0 + 8 + i * 2))
    road('Roads', (-390, -250), (-290, -175), 9, sv0)

    # ---- King Abdullah (begun 2011): the northern buildings and plazas, the
    # widened Mas'a, and the clock tower complex rising to the south
    a0, a1 = F(T['abd_wing'][0]), F(T['abd_wing'][1])
    ta = lambda x, y: lerp(a0, a1, clamp01((y - 180.0) / 510.0))
    pl0, pl1 = F(T['abd_plaza'][0]), F(T['abd_plaza'][1])
    poly_slab('Plazas_North', NORTH_HULL, lambda x, y: lerp(pl0, pl1, clamp01((y - 180) / 500)))
    poly_building('Abd_Wing', NORTH_IN, 40.0, 4, ta, roof_mat='modern_marble',
                  facade_style=('modern_pier', 'modern_arch', 8.0, 6.4))
    poly_building('Abd_Outer', NORTH_OUT, 44.0, 4, lambda x, y: ta(x, y) + 8, roof_mat='modern_marble',
                  facade_style=('modern_pier', 'modern_arch', 8.0, 6.4))
    for (poly, z) in ((NORTH_IN, 40.3), (NORTH_OUT, 44.3)):
        x0, x1, y0, y1 = poly_bbox(poly)
        for i in range(int((x1 - x0) / 26)):
            for j in range(int((y1 - y0) / 26)):
                x, y = x0 + 13 + i * 26, y0 + 13 + j * 26
                if in_poly(x, y, poly) and dist_to_poly(x, y, poly) > 8:
                    pts('Abd_Skylights', 'skylight').append(rec(x, y, z, 0.0, (0.9, 0.9, 0.9), ta(x, y) + 24))
    lamps_in('Lamps_Plaza', NORTH_HULL, 30.0, 0.15, pl1, avoid=[NORTH_IN, NORTH_OUT, OSM_MAIN])
    mm0, mm1 = F(T['abd_minarets'][0]), F(T['abd_minarets'][1])
    for i, (x, y) in enumerate(MINARETS['fath'] + MINARETS['abdullah']):
        minaret('Minarets_Abdullah', x, y, 'saudi', 89.0 if i < 2 else 120.0, lerp(mm0, mm1, i / 4))
    q = NORTH_OUT
    i = max(range(len(q)), key=lambda k: q[k][1] + q[(k + 1) % len(q)][1])
    (gx, gy), ga = edge_point(q, i, 0.5, 4.0)
    gate_portal('Abd_Gate', gx, gy, ga, 40, 50, 9, lerp(a0, a1, 0.9))       # King Abdullah Gate
    tm2 = lambda x, y: lerp(t_masa2, F(25.6), clamp01((y - min(ys)) / (max(ys) - min(ys))))
    poly_building('Masa_2', MASA_POLY, 36.0, 3, tm2, roof_mat='modern_marble',
                  facade_style=('modern_pier', 'modern_arch', 8.0, 6.4))
    build_clock_tower(F(T['clock'][0]), F(T['clock'][1]))
    build_mataf_expansion()
    build_carpets()
    # tunnels, services, transport and drainage (understated)
    sv0, sv1 = F(T['abd_services'][0]), F(T['abd_services'][1])
    m = mb('Tunnels')
    for (yt, k) in ((-40.0, 0), (60.0, 1)):
        xs = 175.0 if yt < 0 else 205.0
        xp = xs
        while terrain_h(xp, yt) < 16.0 and xp < 900:
            xp += 4.0
        t = sv0 + 6 + k * 6
        m.box(xp - 2.0, yt, -1, 6.0, 34.0, 24.0, 'concrete', t, base=-1)
        m.box(xp - 5.2, yt, 0, 0.6, 22.0, 13.0, 'tunnel_dark', t, base=0.0)
        m.arch_panel(xp - 5.6, yt, math.pi / 2, 24.0, 8.0, 15.0, 1.0, 1.0, 1.0, 'concrete', t + 4, base=8.0)
        road('Roads', (xs, yt), (xp - 6, yt), 16.0, t - 8)
    m = mb('Services_Abdullah')
    rnd = random.Random(11)
    for i in range(6):
        x, y = 300 + (i % 2) * 34 + rnd.uniform(-3, 3), 120 + (i // 2) * 44 + rnd.uniform(-3, 3)
        h = rnd.uniform(10, 18)
        m.box(x, y, 0, 24, 30, h, 'concrete', sv0 + i * 4, base=0.0)
        pts('Services_Units', 'vent').append(rec(x - 5, y + 6, h, 0.0, (1, 1, 1), sv0 + i * 4 + 10))
        pts('Services_Units', 'vent').append(rec(x + 5, y - 6, h, 0.0, (1, 1, 1), sv0 + i * 4 + 12))
    for (x, y) in ((345, 270), (362, 248)):
        pts('Water_Tanks', 'tank').append(rec(x, y, 0.0, 0.0, (1, 1, 1), sv0 + 20))
    m = mb('Transport')
    for i in range(4):                          # bus terminal canopies beyond the north buildings
        y = 735 + i * 18
        m.box(0, y, 6.0, 220, 9.0, 0.6, 'canopy', sv0 + 10 + i * 3, base=6.0)
        for k in range(12):
            m.box(-100 + k * 18, y, 0, 0.6, 0.6, 6.0, 'metal_gray', sv0 + 10 + i * 3, base=0.0)
    for k in range(34):                         # elevated guideway from the north
        y = 820 + k * 25
        if terrain_h(40, y) > 5:
            continue
        m.box(40, y, 0, 2.4, 2.4, 9.0, 'concrete', sv1 + k * 0.5, base=0.0)
        m.box(40, y, 9.0, 7.0, 25.2, 1.8, 'concrete', sv1 + k * 0.5 + 4, base=9.0)
    road('Roads', (0, 700), (0, 1500), 26, sv0)
    road('Roads', (-345, 0), (-1400, 0), 22, F(21.5))
    road('Roads', (-345, -170), (-345, 160), 14, F(23.0))
    road('Roads', (-20, -250), (-20, -1500), 22, F(21.0))
    m = mb('Drainage')                          # open drainage channels in the valley
    for (y0, y1) in ((-1500, -420), (760, 1500)):
        n = int((y1 - y0) / 30)
        for i in range(n):
            y = lerp(y0, y1, (i + 0.5) / n)
            x = sum(valley_edges(y)) / 2.0
            if terrain_h(x, y) > 0.3:
                continue
            m.box(x, y, 0, 8.0, 30.4, 0.5, 'concrete', sv1 + 6, base=0.0)
            m.box(x, y, 0.5, 5.0, 30.4, 0.02, 'flood_water', sv1 + 10, base=0.5)


# =============================================================================
# 12  ARCHITECTURAL LIGHTING (real lights; emissive fixtures are instanced)
# =============================================================================

def add_light(coll, name, kind, loc, energy, channel, color=(1.0, 0.78, 0.55), size=1.0,
              target=None, spot=math.radians(40), shadow=True, rot=None):
    ld = bpy.data.lights.new(name, kind)
    ld.color = color
    ld.energy = 0.0
    if kind == 'AREA':
        ld.shape = 'RECTANGLE'
        ld.size, ld.size_y = size if isinstance(size, tuple) else (size, size)
    elif kind == 'SPOT':
        ld.spot_size = spot
        ld.spot_blend = 0.85
        ld.shadow_soft_size = size
    else:
        ld.shadow_soft_size = size
    try:
        ld.use_shadow = shadow
    except AttributeError:
        pass
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    coll.objects.link(ob)
    if target is not None:
        d = Vector(target) - Vector(loc)
        ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    elif rot is not None:
        ob.rotation_euler = rot
    drive(ld, 'energy', channel, energy * LIGHT_SCALE)
    return ob


def build_lights(coll):
    # gentle floods toward the Kaaba from the arcade roofs
    for (x, y) in ((-36, -48), (34, -48), (34, 46), (-36, 46)):
        add_light(coll, 'Flood_Kaaba', 'SPOT', (x, y, 24.0), 30000, 'exterior', (1.0, 0.86, 0.7),
                  1.5, target=(0, 0, 6), spot=math.radians(26))
    # courtyard and roof fills (wide, soft, no shadows)
    add_light(coll, 'Fill_Courtyard', 'AREA', (-2, -1, 60), 16000, 'exterior', (1.0, 0.82, 0.62),
              (100.0, 140.0), rot=(0, 0, 0), shadow=False)
    for (nm, poly, z, k) in (('Fill_SaudiRoof', SAUDI1_POLY, 80, 14000), ('Fill_Fahd', FAHD_POLY, 90, 12000),
                             ('Fill_Masa', MASA_POLY, 90, 9000), ('Fill_North', NORTH_HULL, 120, 26000)):
        x0, x1, y0, y1 = poly_bbox(poly)
        k = 0.34 * (x1 - x0) * (y1 - y0) * k / 14000.0       # same brightness per square metre
        add_light(coll, nm, 'AREA', ((x0 + x1) / 2, (y0 + y1) / 2, z), k, 'exterior', (1.0, 0.82, 0.62),
                  (x1 - x0, y1 - y0), rot=(0, 0, 0), shadow=False)
    # warm light under the historic arcades (chandeliers implied)
    x0, x1, y0, y1 = H_RECT
    for (cx, cy, sx, sy) in (((x0 + x1) / 2, y1 - 6.5, x1 - x0, 11.0), ((x0 + x1) / 2, y0 + 6.5, x1 - x0, 11.0),
                             (x1 - 6.5, (y0 + y1) / 2, 11.0, y1 - y0 - 26), (x0 + 6.5, (y0 + y1) / 2, 11.0, y1 - y0 - 26)):
        add_light(coll, 'Arcade_Glow', 'AREA', (cx, cy, 8.0), 1.6 * sx * sy, 'arcade', (1.0, 0.72, 0.45),
                  (sx, sy), rot=(0, 0, 0), shadow=False)
    # minaret floods from the ground
    mins = [q for v in MINARETS.values() for q in v]
    for (x, y) in mins:
        r = math.hypot(x, y)
        ox, oy = x - x / r * 10, y - y / r * 10
        add_light(coll, 'Flood_Minaret', 'SPOT', (ox, oy, 1.5), 14000, 'minaret', (1.0, 0.88, 0.72),
                  0.6, target=(x, y, 60), spot=math.radians(18), shadow=False)


# =============================================================================
# 13  CROWDS (small, anonymous, dignified; instanced)
# =============================================================================

def figure_colour(rnd):
    p = rnd.random()
    if p < 0.72:
        t = rnd.uniform(0.92, 1.0)
        return (t, t, t * 0.97)
    if p < 0.82:
        return (0.85, 0.78, 0.66)
    if p < 0.90:
        return (0.55, 0.55, 0.55)
    if p < 0.96:
        return (0.05, 0.05, 0.055)
    return rnd.choice(((0.30, 0.38, 0.50), (0.32, 0.42, 0.34), (0.45, 0.33, 0.24)))


SURFACE_MASK = None


def surface_at(x, y):
    """Prayer surfaces in the completed sanctuary: (z, keep probability)."""
    global SURFACE_MASK
    r = math.hypot(x, y)
    if in_zone(x, y, MATAF_HOLE):
        if not in_zone(x, y, COURT_POLY) or dist_to_poly(x, y, COURT_POLY) < 1.5:
            return (0.1, 0.25) if not in_zone(x, y, COURT_POLY) and dist_to_poly(x, y, MATAF_HOLE) < 4 else None
        return (0.1, 1.0) if r > MATAF_R + 1.5 else None
    if in_zone(x, y, COURT_HULL):
        return (22.8, 0.2) if dist_to_poly(x, y, MATAF_HOLE) > 3.0 else None
    if SURFACE_MASK is None:
        SURFACE_MASK = PolyMask([(SAUDI1_POLY, (22.8, 0.25)), (MASA_POLY, (36.4, 0.35)),
                                 (FAHD_POLY, (30.7, 0.25)), (NORTH_IN, (40.7, 0.5)),
                                 (NORTH_OUT, (44.7, 0.5)), (NORTH_HULL, (0.15, 0.8)),
                                 (WEST_PLAZA, (0.15, 0.8)), (SOUTH_PLAZA, (0.15, 0.6))])
    s = SURFACE_MASK.get(x, y)
    if s and abs(s[0] - 30.7) < 0.01:
        for yy in (-48, 0, 48):
            if math.hypot(x + 195, y - yy) < 14:
                return None
    if s and s[0] < 1 and in_zone(x, y, CLOCK_PODIUM, 3):
        return None
    return s


def build_crowds(coll):
    rnd = random.Random(SEED + 3)
    c0, c1 = F(T['prayer_crowd'][0]), F(T['prayer_crowd'][1])
    rows = pts('Crowd_Prayer', 'figure')
    POINTS['Crowd_Prayer']['uniform'] = 1.0
    r = MATAF_R + 2.0
    while r < 700.0:
        n = int(2 * math.pi * r / 0.85)
        for i in range(n):
            a = 2 * math.pi * (i + rnd.uniform(-0.15, 0.15)) / n
            x, y = r * math.cos(a), r * math.sin(a)
            s = surface_at(x, y)
            if not s:
                continue
            z, pk = s
            if rnd.random() > CROWD_DENSITY * pk:
                continue
            ton = lerp(c0, c1, clamp01((r - MATAF_R) / 650.0)) + rnd.uniform(0, 16)
            sc = rnd.uniform(0.92, 1.06)
            rows.append(rec(x, y, z, a + math.pi, (sc, sc, sc), ton, NEVER, figure_colour(rnd)))
        r += 1.25
    # circumambulation crowd (moves counter-clockwise, in GN_Orbit)
    m0, m1 = F(T['mataf_crowd'][0]), F(T['mataf_crowd'][1])
    orbit = []
    r = 8.6
    while r < MATAF_R - 0.5:
        n = int(2 * math.pi * r / 0.7)
        for i in range(n):
            if rnd.random() > MATAF_DENSITY:
                continue
            a = 2 * math.pi * (i + rnd.uniform(-0.3, 0.3)) / n
            v = rnd.uniform(0.75, 1.15)
            bul = max(0.0, 16.4 - r)
            orbit.append((a, r + rnd.uniform(-0.2, 0.2), 0.1, v / r, bul, rnd.uniform(0.92, 1.06),
                          lerp(m0, m1, r / MATAF_R) + rnd.uniform(0, 10), NEVER, figure_colour(rnd)))
        r += 0.75
    make_orbit_object('Crowd_Mataf', coll, 'figure', orbit, ramp=18)
    # points of light suggesting circumambulation in the pre-modern stages
    dots = []
    for i in range(170):
        r = rnd.uniform(11.0, 19.5)
        dots.append((rnd.uniform(0, 2 * math.pi), r, 0.55, 1.5 / r, max(0.0, 16.6 - r), 1.0,
                     F(T['tawaf_lights']) + rnd.uniform(0, 20), F(25.4) + rnd.uniform(0, 18), (1, 1, 1)))
    make_orbit_object('Tawaf_Lights', coll, 'dot', dots, ramp=10)


# =============================================================================
# 14  SKY AND SUN (golden hour toward evening)
# =============================================================================

SUN_KEYS = [  # seconds, elevation deg, strength, colour
    (0.0, 24.0, 3.0, (1.0, 0.80, 0.58)), (12.0, 19.0, 2.9, (1.0, 0.76, 0.52)),
    (18.0, 15.0, 2.7, (1.0, 0.72, 0.47)), (22.0, 10.5, 2.3, (1.0, 0.66, 0.40)),
    (25.0, 6.0, 1.6, (1.0, 0.58, 0.32)), (27.0, 2.5, 0.7, (1.0, 0.50, 0.27)),
    (28.5, 0.0, 0.15, (1.0, 0.48, 0.28)), (30.0, -2.0, 0.0, (1.0, 0.45, 0.28)),
    (32.0, -4.0, 0.0, (1.0, 0.45, 0.28)),
]
SUN_AZ = math.radians(222.0)   # sun toward the plan's south-west, down the valley


def sun_vec(el_deg):
    el = math.radians(el_deg)
    return Vector((math.cos(el) * math.cos(SUN_AZ), math.cos(el) * math.sin(SUN_AZ), math.sin(el)))


def build_sky(coll):
    ld = bpy.data.lights.new('Sun', 'SUN')
    ld.angle = math.radians(1.2)
    sun = bpy.data.objects.new('Sun', ld)
    coll.objects.link(sun)
    for sec, el, st, col in SUN_KEYS:
        d = sun_vec(el)
        sun.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        sun.keyframe_insert('rotation_euler', frame=F(sec))
        ld.energy = st
        ld.keyframe_insert('energy', frame=F(sec))
        ld.color = col
        ld.keyframe_insert('color', frame=F(sec))

    w = bpy.data.worlds.new('Sky')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = N(nt, 'ShaderNodeOutputWorld', (900, 0))
    tc = N(nt, 'ShaderNodeTexCoord', (-1200, 0))
    nrm = N(nt, 'ShaderNodeVectorMath', (-1000, 0), operation='NORMALIZE')
    link(nt, tc.outputs['Generated'], nrm.inputs[0])
    sep = N(nt, 'ShaderNodeSeparateXYZ', (-800, 0))
    link(nt, nrm.outputs[0], sep.inputs[0])
    zf = N(nt, 'ShaderNodeMapRange', (-600, 0))
    link(nt, sep.outputs['Z'], zf.inputs[0])
    zf.inputs[1].default_value = -0.15
    zf.inputs[2].default_value = 1.0

    def ramp(loc, stops):
        r = N(nt, 'ShaderNodeValToRGB', loc)
        el = r.color_ramp.elements
        el[0].position, el[0].color = stops[0][0], (*stops[0][1], 1)
        el[1].position, el[1].color = stops[1][0], (*stops[1][1], 1)
        for p, c in stops[2:]:
            e = el.new(p)
            e.color = (*c, 1)
        link(nt, zf.outputs[0], r.inputs['Fac'])
        return r.outputs['Color']
    gold = ramp((-350, 250), [(0.0, (0.30, 0.22, 0.16)), (0.115, (1.0, 0.68, 0.40)),
                              (0.2, (0.95, 0.80, 0.62)), (0.45, (0.50, 0.62, 0.82)), (1.0, (0.22, 0.38, 0.72))])
    dusk = ramp((-350, -150), [(0.0, (0.02, 0.018, 0.02)), (0.115, (0.62, 0.27, 0.12)),
                               (0.18, (0.32, 0.17, 0.18)), (0.4, (0.07, 0.08, 0.17)), (1.0, (0.012, 0.02, 0.055))])
    fac = N(nt, 'ShaderNodeValue', (-350, -400))
    drive(fac.outputs[0], 'default_value', 'dusk', 1.0)
    col = mix_rgb(nt, fac.outputs[0], gold, dusk, 'MIX', (-50, 100))
    # soft glow around the sun direction
    sv = N(nt, 'ShaderNodeCombineXYZ', (-800, -500))
    for sec, el, st, c in SUN_KEYS:
        d = sun_vec(el)
        for k, comp in enumerate('XYZ'):
            sv.inputs[comp].default_value = d[k]
            sv.inputs[comp].keyframe_insert('default_value', frame=F(sec))
    dot = N(nt, 'ShaderNodeVectorMath', (-600, -500), operation='DOT_PRODUCT')
    link(nt, nrm.outputs[0], dot.inputs[0])
    link(nt, sv.outputs[0], dot.inputs[1])
    g = math_node(nt, 'MAXIMUM', dot.outputs['Value'], 0.0, (-400, -500))
    g1 = math_node(nt, 'POWER', g, 8.0, (-250, -450))
    g2 = math_node(nt, 'POWER', g, 400.0, (-250, -600))
    gs = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', g1, 0.55, (-100, -450)),
                   math_node(nt, 'MULTIPLY', g2, 12.0, (-100, -600)), (50, -500))
    fade = math_node(nt, 'SUBTRACT', 1.0, fac.outputs[0], (50, -650))
    gs = math_node(nt, 'MULTIPLY', gs, math_node(nt, 'ADD', fade, 0.25, (150, -650)), (200, -500))
    col = mix_rgb(nt, gs, col, (1.0, 0.62, 0.32, 1), 'ADD', (300, 0))
    bg = N(nt, 'ShaderNodeBackground', (600, 0))
    link(nt, col, bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.55
    link(nt, bg.outputs[0], out.inputs['Surface'])
    return sun


# =============================================================================
# 15  CAMERA AND LABELS
# =============================================================================

# seconds, orbit angle (deg, around the Kaaba), horizontal radius, height, target
CAM_KEYS = [
    (0.0, -84.0, 640.0, 300.0, (0, 60, 0)),
    (1.8, -88.0, 260.0, 260.0, (0, 10, 0)),
    (4.6, -90.0, 120.0, 190.0, (0, 4, 0)),
    (6.6, -93.0, 125.0, 132.0, (0, 0, 3)),
    (9.2, -99.0, 150.0, 104.0, (0, 0, 4)),
    (12.0, -106.0, 178.0, 110.0, (-2, 0, 5)),
    (15.0, -112.0, 228.0, 136.0, (-2, 2, 5)),
    (18.0, -118.0, 268.0, 152.0, (-2, 0, 5)),
    (20.2, -122.0, 330.0, 190.0, (-8, 8, 6)),
    (22.8, -150.0, 420.0, 230.0, (-60, 10, 10)),
    (25.4, -162.0, 560.0, 300.0, (-40, 140, 20)),
    (26.9, -200.0, 600.0, 320.0, (-40, 110, 28)),
    (28.0, -235.0, 500.0, 270.0, (-15, 60, 15)),      # final flight closes in on the mosque
    (30.0, -257.0, 330.0, 175.0, (0, 8, 5)),
    (32.0, -262.0, 95.0, 96.0, (0, 0, 4)),
]


def build_camera(coll):
    cd = bpy.data.cameras.new('Camera')
    cd.lens = CAM_LENS
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 24.0
    cd.clip_start = 1.0
    cd.clip_end = 12000.0
    cam = bpy.data.objects.new('Camera', cd)
    coll.objects.link(cam)
    tgt = bpy.data.objects.new('Camera_Target', None)
    coll.objects.link(tgt)
    con = cam.constraints.new('TRACK_TO')
    con.target = tgt
    con.track_axis = 'TRACK_NEGATIVE_Z'
    con.up_axis = 'UP_Y'
    for sec, th, R, Z, tg in CAM_KEYS:
        a = math.radians(th)
        cam.location = (R * math.cos(a), R * math.sin(a), Z)
        cam.keyframe_insert('location', frame=F(sec))
        tgt.location = tg
        tgt.keyframe_insert('location', frame=F(sec))
    for ob in (cam, tgt):
        for fc in iter_fcurves(ob):
            for kp in fc.keyframe_points:
                kp.interpolation = 'BEZIER'
                kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'
            fc.update()
    bpy.context.scene.camera = cam
    return cam


# Editorial overlay, in the manner of an architectural "study":
#   top    - cream title band: kicker, serif title, subtitle
#   lower  - caption chip: stage number, tradition/history tag, caption
#   bottom - stage bar 01-04 with the current stage in bold and a progress line
# Fonts: a serif / sans installed on the computer is used when found (no
# fonts are downloaded); otherwise Blender's built-in font.

STAGES = [(0.0, 6.0, 'Foundations'), (6.0, 12.0, 'Early sanctuary'),
          (12.0, 20.0, 'Historic expansions'), (20.0, 32.0, 'Saudi expansions')]

CAPTIONS = [   # start, end, stage number, tag, caption
    (0.5, 3.7, '01', 'ISLAMIC TRADITION',
     "The House whose foundations Ibrahim and Isma'il raised, as the\nQur'an recounts (2:127). Shown here without figures."),
    (3.9, 6.3, '01', 'DOCUMENTED HISTORY  ·  c. 610-634 CE',
     "In the time of the Prophet Muhammad, peace be upon him, and Abu Bakr:\nan open space around the Kaaba, reached between houses."),
    (6.5, 8.9, '02', 'c. 638 AND 647 CE',
     "Caliph Umar sets a low wall around the courtyard; Caliph Uthman\nenlarges it and adds shaded colonnades (as reported)."),
    (9.1, 11.8, '02', 'c. 684 CE',
     "Abd Allah ibn al-Zubayr enlarges the precinct again.\nThe centre around the Kaaba stays open."),
    (12.0, 14.7, '03', 'UMAYYAD ERA  ·  c. 692-715 CE',
     "Higher walls, teak roofs and marble columns with restrained\nornament on the arches. Forms are approximate."),
    (14.9, 17.1, '03', 'ABBASID ERA  ·  754-785 CE',
     "Al-Mansur extends the north and west sides; al-Mahdi orders\nthe colonnades around the Kaaba and adds minarets."),
    (17.3, 19.9, '03', 'OTTOMAN ERA  ·  1570s-1630s',
     "A domed arcade associated with Mimar Sinan; careful repairs follow\nthe flood of 1630. Dome count and spacing approximate."),
    (20.1, 22.4, '04', 'EARLY SAUDI ERA  ·  1920s-1970s',
     "Electric lighting, then the first expansion: two-storey halls around\nthe Ottoman arcade and the Mas'a between Safa and Marwa."),
    (22.6, 24.9, '04', 'KING FAHD EXPANSION  ·  from 1988',
     "Multi-level halls, three domes, King Fahd Gate and two minarets,\nwith escalators, cooling and pale marble courtyards."),
    (25.1, 27.9, '04', 'KING ABDULLAH EXPANSION  ·  begun 2011',
     "Vast northern halls and plazas, inaugurated in 2015 under King Salman.\nThe clock tower complex to the south (2012) is not part of the mosque."),
    (28.3, 31.9, '04', 'AL-MASJID AL-HARAM  ·  TODAY',
     "A living sanctuary, grown outward over centuries\naround the Kaaba at its centre."),
]
KICKER = 'A STUDY IN FOUR STAGES'
TITLE = 'Al-Masjid al-Haram.'
SUBTITLE = 'Makkah  /  from the first line to the living sanctuary'
FOOTER = 'Footprints: OpenStreetMap contributors (ODbL)  ·  terrain: SRTM (NASA/USGS)  ·  heights and details approximate'

# linear values chosen for the AgX view transform (it lifts darks)
INK = (0.002, 0.0018, 0.0016)
GREY = (0.028, 0.026, 0.024)
ACCENT = (0.34, 0.075, 0.025)
CREAM = (0.93, 0.90, 0.84)
PANEL_GAIN = 2.1

FONT_PATHS = {
    'serif': ['C:/Windows/Fonts/georgiai.ttf', '/System/Library/Fonts/Supplemental/Georgia Italic.ttf',
              '/Library/Fonts/Georgia Italic.ttf', '/usr/share/fonts/truetype/crosextra/Caladea-Italic.ttf',
              '/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf',
              'C:/Windows/Fonts/georgia.ttf', '/System/Library/Fonts/Supplemental/Georgia.ttf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', '/usr/share/fonts/truetype/freefont/FreeSerif.ttf'],
    'sans': ['C:/Windows/Fonts/arial.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf',
             '/Library/Fonts/Arial.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
             '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/freefont/FreeSans.ttf'],
    'bold': ['C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
             '/Library/Fonts/Arial Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
             '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'],
}
FONTS = {}


def load_fonts():
    for kind, paths in FONT_PATHS.items():
        FONTS[kind] = None
        for pth in paths:
            if os.path.exists(pth):
                try:
                    FONTS[kind] = bpy.data.fonts.load(pth, check_existing=True)
                    break
                except RuntimeError:
                    continue


def overlay_gain_group():
    """Shared gain for every overlay colour, keyed against the scene
    exposure so the cream panels stay the same tone into the evening."""
    ng = bpy.data.node_groups.get('OverlayGain')
    if ng:
        return ng
    ng = bpy.data.node_groups.new('OverlayGain', 'ShaderNodeTree')
    ng.interface.new_socket('Gain', in_out='OUTPUT', socket_type='NodeSocketFloat')
    go = N(ng, 'NodeGroupOutput', (300, 0))
    v = N(ng, 'ShaderNodeValue', (0, 0))
    v.name = 'Gain'
    link(ng, v.outputs[0], go.inputs[0])
    for sec, ev in EXPOSURE_KEYS:
        v.outputs[0].default_value = 2.0 ** (-ev)
        v.outputs[0].keyframe_insert('default_value', frame=F(sec))
    return ng


def mat_overlay(name, color, alpha=1.0, gradient=None, visible=False, gain=1.0):
    """Flat overlay colour (emission x gain) with a keyed Fade value.
    gradient=(power) fades alpha toward the bottom of the plane."""
    m, nt, out = new_material(name)
    g = N(nt, 'ShaderNodeGroup', (-400, 300))
    g.node_tree = overlay_gain_group()
    em = N(nt, 'ShaderNodeEmission', (200, 100))
    set_in(em, 'Color', (*color, 1))
    link(nt, math_node(nt, 'MULTIPLY', g.outputs[0], gain, (0, 250)), em.inputs['Strength'])
    tr = N(nt, 'ShaderNodeBsdfTransparent', (200, -100))
    val = N(nt, 'ShaderNodeValue', (-400, 0))
    val.name = 'Fade'
    val.outputs[0].default_value = 1.0 if visible else 0.0
    a = math_node(nt, 'MULTIPLY', val.outputs[0], alpha, (0, 0))
    if gradient:
        tc = N(nt, 'ShaderNodeTexCoord', (-600, -300))
        sp = N(nt, 'ShaderNodeSeparateXYZ', (-400, -300))
        link(nt, tc.outputs['Generated'], sp.inputs[0])
        gr = N(nt, 'ShaderNodeMapRange', (-200, -300), interpolation_type='SMOOTHSTEP')
        link(nt, sp.outputs['Y'], gr.inputs[0])
        gr.inputs[1].default_value = 0.0
        gr.inputs[2].default_value = gradient
        a = math_node(nt, 'MULTIPLY', a, gr.outputs[0], (100, -100))
    mx = N(nt, 'ShaderNodeMixShader', (500, 0))
    link(nt, a, mx.inputs[0])
    link(nt, tr.outputs[0], mx.inputs[1])
    link(nt, em.outputs[0], mx.inputs[2])
    link(nt, mx.outputs[0], out.inputs['Surface'])
    # depth-tested (dithered) transparency keeps text in front of its panel;
    # blended sorting by object origin would not
    for attr, val in (('surface_render_method', 'DITHERED'), ('blend_method', 'HASHED')):
        try:
            setattr(m, attr, val)
        except (AttributeError, TypeError):
            pass
    return m


def fade_keys(mat, t0, t1, d=0.35):
    v = mat.node_tree.nodes['Fade'].outputs[0]
    pts_ = [(F(max(0.0, t0 - 0.01)), 0.0), (F(t0 + d), 1.0)]
    if t1 < DURATION:
        pts_ += [(F(t1 - d), 1.0), (F(t1), 0.0)]
    key_socket(v, pts_)


OVERLAY_D = 2.0


def no_shading(ob):
    for attr in ('visible_shadow', 'visible_diffuse', 'visible_glossy', 'visible_transmission',
                 'visible_volume_scatter'):
        try:
            setattr(ob, attr, False)
        except AttributeError:
            pass


def text_obj(name, body, size, mat, loc, cam, coll, font='sans', align='LEFT', layer=0):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = align
    cu.align_y = 'TOP'
    cu.space_line = 1.18
    if FONTS.get(font):
        cu.font = FONTS[font]
    cu.materials.append(mat)
    ob = bpy.data.objects.new(name, cu)
    coll.objects.link(ob)
    ob.parent = cam
    ob.location = (loc[0], loc[1], -OVERLAY_D + 0.002 * (layer + 1))
    no_shading(ob)
    return ob


def panel(name, x0, x1, y0, y1, mat, cam, coll, layer=0):
    m = MB(name)
    m.add([(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [(0, 1, 2, 3)], mat.name)
    ob = m.build(coll, reveal=False)
    ob.parent = cam
    ob.location = (0, 0, -OVERLAY_D + 0.002 * layer - 0.004)
    no_shading(ob)
    return ob


def build_labels(cam, coll):
    load_fonts()
    hh = OVERLAY_D * 12.0 / CAM_LENS          # half height of the frame at the overlay plane
    hw = hh * RES_X / RES_Y
    mx = 0.055                                  # side margin
    L, R = -hw + mx, hw - mx
    show = 0.3

    # --- top title band -----------------------------------------------------
    band = mat_overlay('ov_band', CREAM, alpha=0.96, gain=PANEL_GAIN)
    fade_keys(band, show, DURATION)
    panel('Overlay_Band', -hw * 1.02, hw * 1.02, hh * 0.755, hh * 1.02, band, cam, coll, 0)
    grey = mat_overlay('ov_grey', GREY)
    ink = mat_overlay('ov_ink', INK)
    fade_keys(grey, show, DURATION)
    fade_keys(ink, show, DURATION)
    top = hh - 0.06
    text_obj('Ov_Kicker', KICKER, 0.021, grey, (L, top), cam, coll, 'sans', layer=1)
    text_obj('Ov_Title', TITLE, 0.082, ink, (L, top - 0.03), cam, coll, 'serif', layer=1)
    text_obj('Ov_Subtitle', SUBTITLE, 0.022, grey, (L, top - 0.125), cam, coll, 'sans', layer=1)

    # --- bottom stage bar ---------------------------------------------------
    py0, py1 = -hh + 0.05, -hh + 0.205
    bar = mat_overlay('ov_bar', CREAM, alpha=0.95, gain=PANEL_GAIN)
    fade_keys(bar, show, DURATION)
    panel('Overlay_StageBar', L, R, py0, py1, bar, cam, coll, 0)
    colw = (R - L - 0.06) / 4
    for i, (t0, t1, nm) in enumerate(STAGES):
        x = L + 0.03 + i * colw
        num = mat_overlay(f'ov_stage_num_{i}', GREY)
        fade_keys(num, show, DURATION)
        text_obj(f'Ov_StageNum_{i}', f'0{i + 1}', 0.017, num, (x, py1 - 0.03), cam, coll, layer=1)
        off = mat_overlay(f'ov_stage_off_{i}', GREY)
        on = mat_overlay(f'ov_stage_on_{i}', INK)
        # inactive name is shown outside the stage, bold name during it
        v = off.node_tree.nodes['Fade'].outputs[0]
        kv = [(F(0), 0.0), (F(show + 0.35), 1.0)]
        if t0 > 0:
            kv += [(F(t0 - 0.2), 1.0), (F(t0 + 0.2), 0.0)]
        if t1 < DURATION:
            kv += [(F(t1 - 0.2), 0.0), (F(t1 + 0.2), 1.0)]
        key_socket(v, sorted(kv))
        fade_keys(on, max(show, t0 - 0.2), t1 + 0.2 if t1 < DURATION else DURATION, 0.4)
        text_obj(f'Ov_StageOff_{i}', nm, 0.024, off, (x, py1 - 0.058), cam, coll, 'sans', layer=1)
        text_obj(f'Ov_StageOn_{i}', nm, 0.024, on, (x, py1 - 0.058), cam, coll, 'bold', layer=2)
    # progress line: grey track + ink line growing with the timeline
    track = mat_overlay('ov_track', (0.30, 0.29, 0.27))
    fade_keys(track, show, DURATION)
    ly = py1 - 0.112
    panel('Overlay_Track', L + 0.03, R - 0.03, ly, ly + 0.003, track, cam, coll, 1)
    prog = mat_overlay('ov_progress', INK)
    fade_keys(prog, show, DURATION)
    pr = panel('Overlay_Progress', 0.0, R - L - 0.06, ly - 0.0005, ly + 0.0035, prog, cam, coll, 2)
    pr.location.x = L + 0.03
    pr.scale.x = 0.001
    pr.keyframe_insert('scale', index=0, frame=1)
    pr.scale.x = 1.0
    pr.keyframe_insert('scale', index=0, frame=int(DURATION * FPS))
    for fc in iter_fcurves(pr):
        for kp in fc.keyframe_points:
            kp.interpolation = 'LINEAR'
    foot = mat_overlay('ov_footer', GREY, alpha=0.85)
    fade_keys(foot, show, DURATION)
    text_obj('Ov_Footer', FOOTER, 0.0155, foot, (L + 0.03, ly - 0.014), cam, coll, 'sans', layer=1)

    # --- caption chip (one per moment) ---------------------------------------
    cy1 = py1 + 0.15
    cy0 = py1 + 0.025
    chip = mat_overlay('ov_chip', CREAM, alpha=0.95, gain=PANEL_GAIN)
    fade_keys(chip, CAPTIONS[0][0], DURATION)
    panel('Overlay_Chip', L, R, cy0, cy1, chip, cam, coll, 0)
    for i, (t0, t1, num, tag, cap) in enumerate(CAPTIONS):
        acc = mat_overlay(f'ov_chip_num_{i}', ACCENT)
        tg = mat_overlay(f'ov_chip_tag_{i}', GREY)
        tx = mat_overlay(f'ov_chip_text_{i}', INK)
        for mm in (acc, tg, tx):
            fade_keys(mm, t0, t1 if i < len(CAPTIONS) - 1 else DURATION)
        text_obj(f'Ov_ChipNum_{i}', num, 0.06, acc, (L + 0.03, cy1 - 0.028), cam, coll, 'serif', layer=1)
        text_obj(f'Ov_ChipTag_{i}', tag, 0.017, tg, (L + 0.16, cy1 - 0.026), cam, coll, 'sans', layer=1)
        text_obj(f'Ov_ChipText_{i}', cap, 0.0235, tx, (L + 0.16, cy1 - 0.055), cam, coll, 'sans', layer=1)


# =============================================================================
# 16  RENDER SETTINGS AND ENTRY POINT
# =============================================================================

def parse_args():
    import argparse
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser(description='Al-Masjid al-Haram procedural animation')
    p.add_argument('--render', action='store_true')
    p.add_argument('--engine', choices=['EEVEE', 'CYCLES'], default=None)
    p.add_argument('--output', default=None)
    p.add_argument('--save', default=None)
    p.add_argument('--preview', action='store_true')
    p.add_argument('--frames', default=None)
    p.add_argument('--stills', default=None)
    return p.parse_args(argv)


def setup_render(args):
    sc = bpy.context.scene
    r = sc.render
    r.resolution_x, r.resolution_y = RES_X, RES_Y
    r.resolution_percentage = 50 if args.preview else 100
    r.fps = FPS
    sc.frame_start = 1
    sc.frame_end = int(DURATION * FPS)
    engine = (args.engine or ENGINE).upper()
    if engine == 'CYCLES':
        r.engine = 'CYCLES'
        sc.cycles.samples = 16 if args.preview else CYCLES_SAMPLES
        sc.cycles.use_denoising = True
        sc.cycles.use_adaptive_sampling = True
        sc.cycles.max_bounces = 6
        try:
            r.use_persistent_data = True
        except AttributeError:
            pass
    else:
        try:
            r.engine = 'BLENDER_EEVEE_NEXT'
        except TypeError:
            r.engine = 'BLENDER_EEVEE'
        ee = sc.eevee
        for attr, val in (('taa_render_samples', 8 if args.preview else EEVEE_SAMPLES),
                          ('use_shadows', True), ('use_raytracing', True),
                          ('ray_tracing_method', 'SCREEN'), ('shadow_ray_count', 2),
                          ('shadow_step_count', 8), ('use_shadow_jitter_viewport', False),
                          ('fast_gi_method', 'GLOBAL_ILLUMINATION'), ('use_gtao', True),
                          ('gtao_distance', 2.0), ('use_bloom', True), ('bloom_threshold', 1.2),
                          ('bloom_intensity', 0.04), ('shadow_cube_size', '2048'),
                          ('shadow_cascade_size', '4096'), ('use_soft_shadows', True),
                          ('volumetric_end', 2000.0), ('clamp_surface_indirect', 10.0)):
            try:
                setattr(ee, attr, val)
            except (AttributeError, TypeError):
                pass
        try:
            ee.ray_tracing_options.resolution_scale = '2'
        except (AttributeError, TypeError):
            pass
    vs = sc.view_settings
    try:
        vs.view_transform = 'AgX'
        for look in ('AgX - Medium High Contrast', 'Medium High Contrast', 'None'):
            try:
                vs.look = look
                break
            except TypeError:
                continue
    except TypeError:
        vs.view_transform = 'Filmic'
    for sec, ev in EXPOSURE_KEYS:
        vs.exposure = ev
        vs.keyframe_insert('exposure', frame=F(sec))
    r.film_transparent = False
    r.use_motion_blur = False
    # Inside the Blender window the working folder can be read-only (e.g. Program
    # Files), so default to a folder in the user's home directory there.
    base_dir = os.getcwd() if bpy.app.background else os.path.expanduser('~')
    out = args.output or os.path.join(base_dir, 'masjid_al_haram_render', 'masjid_al_haram.mp4')
    r.filepath = out
    try:
        r.image_settings.media_type = 'VIDEO'
    except (AttributeError, TypeError):
        pass
    try:
        r.image_settings.file_format = 'FFMPEG'
        r.ffmpeg.format = 'MPEG4'
        r.ffmpeg.codec = 'H264'
        r.ffmpeg.constant_rate_factor = 'HIGH'
        r.ffmpeg.ffmpeg_preset = 'GOOD'
        r.ffmpeg.gopsize = FPS
    except (AttributeError, TypeError):
        r.image_settings.file_format = 'PNG'
        r.filepath = os.path.join(os.path.dirname(out), 'frame_')
    return out


def clear_scene():
    """Start from an empty scene. From the command line Blender is reset to
    factory settings; inside the Blender window (Run Script) a factory reset
    would also wipe the running script, so the data is removed by hand."""
    if bpy.app.background:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        return
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.curves, bpy.data.materials,
                 bpy.data.node_groups, bpy.data.lights, bpy.data.cameras, bpy.data.worlds,
                 bpy.data.actions, bpy.data.collections):
        for block in list(coll):
            try:
                coll.remove(block)
            except (ReferenceError, RuntimeError):
                pass
    for sc in bpy.data.scenes:
        if sc.animation_data:
            sc.animation_data_clear()


# Elements that sink away when the Mataf expansion begins (object names).
RETIRE_AT_MATAF = ('Abbasid', 'Abbasid_Arches', 'Abbasid_Cols', 'Abbasid_Domes', 'Abbasid_Lanterns',
                   'Abbasid_Merlons', 'Abbasid_OttArches', 'Abbasid_Wall', 'Saudi_Ring_In_Piers',
                   'Saudi_Ring_In_Arches', 'Column_Fixtures')


def retire_objects(names, frame):
    """Bring the removal time (t_off) of whole objects forward to `frame`."""
    for n in names:
        ob = bpy.data.objects.get(n)
        if ob is None or ob.type != 'MESH':
            continue
        a = ob.data.attributes.get('t_off')
        if a is None:
            continue
        vals = [0.0] * len(a.data)
        a.data.foreach_get('value', vals)
        a.data.foreach_set('value', [min(v, frame + (i % 7)) for i, v in enumerate(vals)])
        ob.data.update()


def build_scene():
    clear_scene()
    _GN_VARIANTS.clear()
    sc = bpy.context.scene
    sc.name = 'Masjid_al_Haram'
    sc.unit_settings.system = 'METRIC'
    sc.render.fps = FPS
    sc.frame_start, sc.frame_end = 1, int(DURATION * FPS)

    C = {k: new_collection(k) for k in ('Control', 'Prototypes', 'Landscape', 'Plan', 'Kaaba',
                                         'City', 'Historic', 'Saudi', 'Infrastructure', 'Lighting',
                                         'Crowds', 'Camera')}
    make_control(C['Control'])
    build_materials()
    build_gn_groups()
    build_prototypes(C['Prototypes'])
    build_terrain(C['Landscape'])
    build_plan(C['Plan'])
    build_kaaba(C['Kaaba'])
    build_mataf_and_paving(C['Kaaba'])
    build_city(C['City'])
    build_historic()
    build_saudi()
    build_lights(C['Lighting'])
    build_crowds(C['Crowds'])
    build_sky(C['Lighting'])
    cam = build_camera(C['Camera'])
    build_labels(cam, C['Camera'])
    key_channels()

    # Turn the collected meshes and instance sets into objects
    def target_coll(name):
        n = name.lower()
        if n.startswith(('kaaba', 'paving', 'zamzam')):
            return C['Kaaba']
        if any(n.startswith(p) for p in ('saudi', 'masa', 'fahd', 'abd', 'minarets_saudi',
                                          'minarets_fahd', 'minarets_abdullah', 'plazas', 'lamps')):
            return C['Saudi']
        if any(n.startswith(p) for p in ('roads', 'tunnels', 'services', 'transport', 'drainage',
                                          'bridges', 'cooling', 'water')):
            return C['Infrastructure']
        if n.startswith(('houses', 'city')):
            return C['City']
        if n.startswith(('crowd',)):
            return C['Crowds']
        if n.startswith(('column_fixtures',)):
            return C['Lighting']
        return C['Historic']
    for name, m in MESHES.items():
        m.build(target_coll(name))
    for name, p in POINTS.items():
        make_points_object(name, target_coll(name), p['proto'], p['recs'], uniform=p['uniform'])
    retire_objects(RETIRE_AT_MATAF, F(T['mataf'][0]))
    sc.frame_set(1)


def main():
    args = parse_args()
    build_scene()
    out = setup_render(args)
    if args.save:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.save))
        print('Saved', os.path.abspath(args.save))
    sc = bpy.context.scene
    if args.stills:
        base = os.path.dirname(out)
        os.makedirs(base, exist_ok=True)
        try:
            sc.render.image_settings.media_type = 'IMAGE'
        except (AttributeError, TypeError):
            pass
        sc.render.image_settings.file_format = 'PNG'
        for s in args.stills.split(','):
            fr = int(round(F(float(s))))
            sc.frame_set(fr)
            sc.render.filepath = os.path.join(base, f'still_{float(s):05.1f}s.png')
            bpy.ops.render.render(write_still=True)
            print('Rendered', sc.render.filepath)
        return
    if args.render:
        if args.frames:
            a, b = args.frames.split('-')
            sc.frame_start, sc.frame_end = int(a), int(b)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        if not args.save:
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(out), 'masjid_al_haram.blend'))
        print(f'Rendering frames {sc.frame_start}-{sc.frame_end} to {out}')
        bpy.ops.render.render(animation=True)
        print('Done:', out)


if __name__ == '__main__':
    main()
