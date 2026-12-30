"""Blender fittings for the 73 m car ferry. See ISE-FERRY-SHIP.md.
Run scripts/fleet_models.py -- ferry73 to combine with the waterline loft.
Coordinate axes (m) are X starboard, Y up, Z aft, before glTF conversion.
"""
from math import cos, sin, tau


def equip(box, rod, rail, drum, face):
    porcelain, steel, blue, dark = 0xE9EDE9, 0x819699, 0x264659, 0x233137
    timber, glass, mint, deck = 0xB98F63, 0x20485A, 0x70C6A8, 0x526E69
    silver, amber, safety = 0xB6C6C6, 0xE0AD44, 0xF0752C
    sides = (-1, 1)

    def fence(y, z, span, n):
        for a in (.53, 1.05):
            box(porcelain, 0, y+a, z, span, .067, .067)
        for j in range(n+1):
            box(silver, span*(j/n-.5), y+.52, z, .064, 1.05, .064)

    def windlass(x, z):
        box(deck, x, 6.43, z, 1.55, .16, 1.36)
        drum(x, 6.94, z, 1.12, .46, steel)
        for q in (-.37, .37):
            rod(dark, (x+q, 6.48, z+1.4), (x+q, 7.04, z+1.4), .165, 7, .195)

    # Closed vehicle ramp. Deep longitudinal beams, hinges, paired lifting
    # cylinders, guide stripes, and the lugs on each side of the door.
    for i in range(9):
        x = (i-4)*.96
        box(steel, x, 3.81, 36.614, .115, 4.31, .07)
        if i % 2 == 0:
            rod(steel, (x-.22, 1.6, 36.54), (x+.22, 1.6, 36.54), .12, 8)
    for i in range(6):
        box(steel, 0, 1.91+i*.78, 36.60, 7.88, .092, .034)
    box(amber, 0, 5.98, 36.63, 8.15, .105, .052)
    fence(6.35, 36.14, 11.72, 7)
    fence(6.35, -35.36, 5.68, 4)
    fence(9.17, 26.82, 10, 6)
    fence(9.17, -26.83, 9.7, 6)
    fence(12.03, 11.16, 9.9, 6)
    box(deck, 0, 12.049, -5.03, 11.61, .035, 31.88)
    box(deck, 0, 9.19, 18.91, 12.81, .039, 15.44)
    box(steel, 0, 6.45, -33.25, 4.1, .2, 3.25)
    for j in range(7):
        box(steel, 0, 6.58, -34.6+j*.45, 3.99, .08, .08)

    for s in sides:
        for y, run, dz, x, count, h in [(7.86, 47.8, 0, 6.737, 26, 1.29),
                                         (10.62, 32.98, -7.4, 6.012, 18, 1.29)]:
            for i in range(count+1):
                z = dz+run*(i/count-.5)
                box(porcelain, s*x, y, z, .061, h, .12 if i % 5 else .38)
            box(silver, s*x, y-.635, dz, .078, .08, run+.25)
        # Side loading doors, vents, dark openings in the garage and rub rails.
        for z in (-18.2, 17.7):
            box(steel, s*6.848, 3.65, z, .075, 3.19, 1.95)
            box(porcelain, s*6.88, 3.65, z, .018, 2.89, 1.72)
            box(glass, s*6.895, 4.2, z, .01, .67, 1.24)
        for i in range(9):
            z = -14+3.5*i
            box(blue, s*6.846, 4.52, z, .046, .81, 2.56)
            for dy in (-.24, 0, .24):
                box(silver, s*6.872, 4.52+dy, z, .045, .047, 2.57)
        for z in (-13.8, -7.4, 0, 7.4, 13.8):
            rod(dark, (s*6.87, 2.22, z), (s*6.9, 2.22, z), .179, 10)
        rail(s*6.27, 9.17, 10.4, 25.59, porcelain)
        rail(s*5.95, 12.03, -19.8, 10.07, porcelain)
        rail(s*6.72, 12.21, -25.69, -19.96, porcelain)
        rail(s*5.8, 6.35, 27.3, 35.9, porcelain)
        for z1, z2, x1, x2 in [(-35.36, -31.05, 2.85, 5.15), (-31.05, -27, 5.15, 5.94)]:
            for h in (.53, 1.05):
                rod(porcelain, (s*x1, 6.35+h, z1), (s*x2, 6.35+h, z2), .039)
            for j in (0, .5, 1):
                box(silver, s*(x1+j*(x2-x1)), 6.88, z1+j*(z2-z1), .068, 1.06, .068)
        for z in (-30.32, 30.82):
            windlass(s*3.7, z)
        rod(amber, (s*4.36, 1.61, 36.22), (s*4.38, 5.94, 36.1), .12, 7)
        rod(steel, (s*5.24, 2.2, 35.72), (s*4.35, 5.79, 36.25), .067, 6)
        box(blue, s*4.92, 3.89, 36.51, .84, .58, .13)
        # The bow visor seam follows the rake, with fairleads and recessed hawse.
        rod(steel, (s*4.27, 6.34, -34.08), (s*4.27, 2.55, -32.8), .061)
        rod(steel, (s*4.27, 2.55, -32.8), (s*1.96, 2.55, -34.8), .06)
        rod(blue, (s*5.28, 3.9, -30.26), (s*5.71, 3.9, -30.45), .49, 10)
        rod(dark, (s*5.8, 3.67, -30.42), (s*5.8, 4.16, -30.42), .127, 6)
        for d in (-.32, .32):
            rod(dark, (s*5.8, 3.7, -30.42), (s*5.79, 3.92, -30.42+d), .106)
        # Main deck tower, compact mast wings and controls.
        for i in (-1, 0, 1):
            rod(porcelain, (s*5.17, 13.18, -22.91+i*1.37),
                (s*5.37, 14.54, -23.13+i*1.5), .064)
        box(steel, s*5.97, 12.86, -24.66, .68, 1.3, .52)
        box(dark, s*5.97, 13.56, -24.66, .77, .12, .63)
        rod(porcelain, (s*3.61, 14.81, -22.3), (s*3.61, 17.2, -22.3), .038)
        box(blue, s*6.61, 13.45, -24, .37, .39, .74)
        # Exterior access from the open stern promenade to the upper lounge.
        for i in range(12):
            box(silver, s*4.68, 9.27+i*.244, 13.87-i*.244, 1.16, .096, .3)
        for x in (4.10, 5.26):
            rod(silver, (s*x, 9.22, 13.9), (s*x, 11.97, 11.12), .081)
            rod(porcelain, (s*x, 10.23, 13.89), (s*x, 13.04, 11.09), .047)
            box(porcelain, s*x, 9.73, 13.89, .064, 1.04, .064)
        # Twin exhaust casings. Recessed louvres, flues and dark crowns.
        for z in (16.02, 17.46):
            rod(dark, (s*4.14, 14.84, z), (s*4.14, 15.35, z+.05), .41, 10)
        for j in range(8):
            box(dark, s*5.201, 10.5+j*.176, 16.42, .075, .107, 3.92)
        for z in (20.67, 23.12, 25.57):
            for x in (1.54, 3.7):
                box(timber, s*x, 9.72, z, 1.86, .118, .45)
                box(timber, s*x, 10.03, z+.234, 1.86, .56, .078)
                for dx in (-.71, .71):
                    box(steel, s*x+dx, 9.43, z, .095, .51, .43)
        # Canister rafts, over-centre straps and ventilators on the sun deck.
        for z in (-12.8, -10.65, -8.5, 4.2, 6.35, 8.5):
            x = 5.27*s
            box(steel, x, 12.22, z, .88, .37, 1.22)
            rod(porcelain, (x, 12.76, z-.78), (x, 12.76, z+.78), .436, 9)
            for d in (-.54, .54):
                rod(steel, (x, 12.76, z+d-.039), (x, 12.76, z+d+.039), .457, 9)
        for z in (-15.34, -4.89, -1.92, 1.06):
            box(silver, s*1.69, 12.38, z, 2.31, .66, 2.18)
            rod(dark, (s*1.69, 12.64, z), (s*1.69, 12.75, z), .811, 10)
            for j in range(-2, 3):
                box(steel, s*1.69+j*.281, 12.768, z, .071, .046, 1.19)
        # Lifebuoys on the after rails.
        for j in range(12):
            def at(k):
                return s*6.34, 9.91+.357*sin(k*tau/12), 19.67+.357*cos(k*tau/12)
            rod(porcelain if j % 3 == 0 else safety, at(j), at(j+1), .078)
        rod(porcelain, (s*1.78, 9.18, 16.42), (0, 16.2, 17.5), .114)
        rod(porcelain, (s*1.19, 9.18, 18.89), (0, 16.2, 17.5), .114)
    for y, z, w in [(7.88, -27.04, 9.82), (7.88, 27.04, 9.82),
                    (10.55, -25.74, 9.51), (10.55, 11.21, 6.02)]:
        box(glass, 0, y, z, w, 1.25, .16)
        for i in range(7):
            box(porcelain, (i/6-.5)*w, y, z, .123, 1.38, .187)
    for j in range(10):
        rod(porcelain, ((j-4.5)*.984, 13.19, -25.44), ((j-4.5)*.985, 14.56, -25.91), .06)
        box(porcelain, (j-4.5)*.98, 13.85, -20.4, .104, 1.36, .137)
    for y, z, w in [(16.36, -23.45, 2.76), (16.27, 17.5, 4.28), (19, 17.5, 2.32)]:
        box(porcelain, 0, y, z, w, .138, .177)
        box(steel, 0, y+.18, z, .67, .25, .67)
        for s in sides:
            rod(porcelain, (0, y-.98, z), (s*.49*w, y, z), .06)
            rod(porcelain, (s*.47*w, y, z), (s*.47*w, y+1.64, z), .034)
    # A low skylight on the upper deck with a contrasting combing.
    box(steel, 0, 12.27, 6.45, 4.62, .46, 6.87)
    for s in sides:
        for j in range(6):
            z = 3.22+j*1.1
            face(blue, (0, 12.9, z), (0, 12.9, z+1.04),
                 (s*2.14, 12.52, z+1.04), (s*2.14, 12.52, z))
        for z in (3.22, 9.76):
            face(mint, (0, 12.91, z), (s*2.16, 12.48, z), (0, 12.48, z))
        for j in range(7):
            z = 3.22+j*1.1
            rod(silver, (0, 12.89, z), (s*2.13, 12.51, z), .048)
