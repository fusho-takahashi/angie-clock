// Angie Clock — Pixel 6 Pro（横置き）を収める置き時計
// 座標: 6 Pro の中心が原点。正面から見て x = 右、y = 上。単位 mm。
// モデル内部では z = 奥として組み、出力時に z を反転する（正面 = +z、背面 = -z）。
// 書き出し: part を切り替えて F6 → STL（または model/build.sh）

include <angie_shapes.scad>

part = "all";  // [all, box, lid, shield, rim, legs, feet, arm_l, arm_r, hand_l, hand_r]

/* [6 Pro] */
phone = [163.9, 75.9, 8.9];   // 公式の外形
cam_from_end = 17;            // 縦持ち上端からカメラバーまで
cam_w = 21.6;                 // カメラバーの幅
cam_h = 3;                    // カメラバーの出っ張り
clr = 0.5;                    // 6 Pro まわりのすき間

/* [給電] */
usb_gap = 7;                  // USB-C 側の通り道（アダプタ 6.5mm + 余裕）
cable_slot = [10, 22];        // ふたのケーブル穴（幅, 高さ）

/* [箱] */
wall = 2;
front_t = 2;                  // 正面の板
lid_t = 2.5;
lip = [1.6, 3];               // ふたのはめ込み（厚み, 深さ）
fit = 0.2;                    // はめ込みのすき間
inner_r = 4.5;                // 角の丸み（内側）。6 Pro の角（実測 r≈4.5〜5）+ すき間より小さくする
stand = [40, 60, 4];          // ふたの脚（奥行き, 高さ, 厚み）

/* [前面パーツ] */
shield_t = 4;
rim_w = 5;                    // 顔窓の黒い縁の幅（盾の穴と顔窓のあいだ）
rim_edge = 0.6;               // 縁の斜面の、顔窓側のふちの厚さ
rim_gap = 0.2;                // 縁と盾の穴のすき間
rim_step = 0.1;               // 斜面を作る段の高さ
leg_t = 2.5;
foot_t = 4;
arm_t = 3;
hand_t = 3;
groove = [1.2, 0];            // 手・足の縁の溝（幅, 深さ）。深さ 0 で溝なし（フラット）

/* [位置決めピン] */
pin = [2, 1.6];               // パーツ裏のピン（直径, 高さ）。高さは箱の正面の板より低くする
pin_fit = 0.3;                // 穴の直径の余裕
// ピンの位置。パーツの縁・顔窓・箱の外周から 1.4mm 以上離れ、なるべく離れた点を選んだ
pins_shield = [[-72, 37], [75, 38], [-2, -51]];
pins_legs   = [[-33.5, -41], [-15, -59], [13.5, -60.5], [29, -43]];
pins_feet   = [[-31, -66], [-16.5, -69], [16, -69], [30.5, -65.5]];
pins_arm_l  = [[-70, 5.5], [-66, -6]];
pins_hand_l = [[-82, 15.5], [-79, -0.5]];
pins_arm_r  = [[70.5, 6], [79.5, -12]];
pins_hand_r = [[54, -22]];    // 盾の上に重なるので、盾の穴に差す
pins_on_box = concat(pins_shield, pins_legs, pins_feet, pins_arm_l, pins_hand_l, pins_arm_r);

$fn = 64;
assert(lip[1] >= cam_h, "はめ込み縁の深さはカメラバーの出っ張り以上にする");
assert(pin[1] < front_t, "ピンは箱の正面の板を突き抜けない高さにする");

// ---- 寸法の派生値 ----
box_r = inner_r + wall;                 // 角の丸み（外側）。内側と同心にして角の壁を wall に保つ
px = phone.x / 2 + clr;                 // 6 Pro ポケットの半幅
py = phone.y / 2 + clr;
inner_x0 = -px;
inner_x1 = px + usb_gap;
inner_y1 = py;
foot_min_y = min([for (p = concat(foot_l, foot_r)) p.y]);
inner_y0 = foot_min_y + wall;           // 箱の底 = 足の裏
// ふたのはめ込み縁は 6 Pro の背面より後ろに来るようにし、縁が 6 Pro の背面のふちを押さえる
box_d = front_t + phone.z + 2 * clr + lip[1];  // 箱の殻の奥行き（ふた抜き）

module rrect(x0, y0, x1, y1, r) {
    translate([x0 + r, y0 + r]) offset(r = r) square([x1 - x0 - 2 * r, y1 - y0 - 2 * r]);
}
module box_outline() { rrect(inner_x0 - wall, inner_y0 - wall, inner_x1 + wall, inner_y1 + wall, box_r); }
module box_inner()   { rrect(inner_x0, inner_y0, inner_x1, inner_y1, inner_r); }

module window_outer() {  // 盾の窓（顔 + 黒い縁）。公式の縁はパーツ間にすき間があるため、顔の輪郭を広げて作る
    offset(r = rim_w) polygon(face);
}
module shield2d() {
    difference() {
        offset(delta = -0.2) offset(delta = 0.2) union() { polygon(shield_l); polygon(shield_r); }
        window_outer();
    }
}
module shield_full2d() { offset(delta = -0.2) offset(delta = 0.2) union() { polygon(shield_l); polygon(shield_r); } }

// 正面から見える面に溝を彫った板（正面 = z の小さい側）
module grooved(t) {
    difference() {
        linear_extrude(t) children();
        if (groove[1] > 0) translate([0, 0, -0.01]) linear_extrude(groove[1] + 0.01)
            difference() { children(); offset(delta = -groove[0]) children(); }
    }
}

// ---- 箱（黒） ----
module box() {
    difference() {
        linear_extrude(box_d) box_outline();
        // 中の空間
        translate([0, 0, front_t]) linear_extrude(box_d) box_inner();
        // 顔の窓（画面が見える穴）
        translate([0, 0, -1]) linear_extrude(front_t + 2) polygon(face);
        // 前面パーツのピン穴
        pin_holes(pins_on_box, -1, front_t + 2);
    }
    // 6 Pro の下の棚（USB-C 側の通り道は空ける）
    translate([inner_x0, -py - 2, front_t]) cube([px * 2, 2, box_d - front_t - lip[1] - fit]);
    // USB-C 側の止め（アダプタより上だけ）
    translate([px, 10, front_t]) cube([1.5, py - 10, box_d - front_t - lip[1] - fit]);
}

// ---- ふた（黒） ----
module lid() {
    cam_x0 = -phone.x / 2 + cam_from_end - clr;
    cam_x1 = -phone.x / 2 + cam_from_end + cam_w + clr;
    slot_x = inner_x1 - cable_slot[0] / 2 - 1;
    translate([0, 0, box_d]) difference() {
        union() {
            linear_extrude(lid_t) box_outline();
            // はめ込みの縁
            translate([0, 0, -lip[1]]) linear_extrude(lip[1])
                difference() { offset(delta = -fit) box_inner(); offset(delta = -fit - lip[0]) box_inner(); }
            // 脚（2 枚）
            for (sx = [-60, 60]) translate([sx - stand[2] / 2, inner_y0 - wall, lid_t])
                rotate([90, 0, 90]) linear_extrude(stand[2])
                    polygon([[0, 0], [0, stand[0]], [stand[1], 0]]);
        }
        // カメラバーの逃げ（はめ込み縁だけ切る。カメラバーは縁の高さまで出る）
        translate([cam_x0, -py, -lip[1] - 1]) cube([cam_x1 - cam_x0, py * 2, lip[1] + 1]);
        // ケーブル穴（下端まで開ける）
        translate([slot_x - cable_slot[0] / 2, inner_y0 - wall - 1, -lip[1] - 1])
            cube([cable_slot[0], cable_slot[1] + wall + 1, lip[1] + lid_t + 2]);
    }
}

// ---- 顔窓の縁（黒） ----
// 盾の穴と顔窓のあいだを埋め、盾の表面（shield_t）から顔窓のふち（rim_edge）まで斜めに下がる。
// 盾の穴と顔窓にはさまれて位置が決まるので、ピンは付けない
module rim() {
    run = rim_w - rim_gap;  // 斜面の水平の長さ
    n = ceil((shield_t - rim_edge) / rim_step);
    translate([0, 0, -rim_edge]) linear_extrude(rim_edge)
        difference() { offset(r = run) polygon(face); polygon(face); }
    for (i = [0 : n - 1]) {
        z0 = rim_edge + i * (shield_t - rim_edge) / n;
        z1 = rim_edge + (i + 1) * (shield_t - rim_edge) / n;
        translate([0, 0, -z1]) linear_extrude(z1 - z0 + 0.01)
            difference() { offset(r = run) polygon(face); offset(r = run * (z0 - rim_edge) / (shield_t - rim_edge)) polygon(face); }
    }
}

// ---- 位置決めピン ----
// パーツの裏（z = z0）から奥へ伸びるピン。先を細くして差しやすくする
module pins(pts, z0) { for (p = pts) translate([p.x, p.y, z0]) cylinder(h = pin[1], d1 = pin[0], d2 = pin[0] - 0.4); }
module pin_holes(pts, z0, h) { for (p = pts) translate([p.x, p.y, z0]) cylinder(h = h, d = pin[0] + pin_fit); }

// ---- 前面パーツ（z < 0 側に積む） ----
module shield() {
    difference() {
        translate([0, 0, -shield_t]) linear_extrude(shield_t) shield2d();
        pin_holes(pins_hand_r, -shield_t - 1, pin[1] + 0.4 + 1);  // 右手のピン穴（正面から）
    }
    pins(pins_shield, 0);
}
module legs() {
    pins(pins_legs, 0);
    translate([0, 0, -leg_t]) linear_extrude(leg_t)
        difference() {
            union() { polygon(leg_l); polygon(leg_r); }
            shield_full2d(); polygon(foot_l); polygon(foot_r);
        }
}
module feet() { pins(pins_feet, 0); translate([0, 0, -foot_t]) grooved(foot_t) { polygon(foot_l); polygon(foot_r); } }
module arm_l() { pins(pins_arm_l, 0); translate([0, 0, -arm_t]) linear_extrude(arm_t) difference() { polygon(arm_l); shield_full2d(); polygon(hand_l); } }
module arm_r() {
    pins(pins_arm_r, 0);
    translate([0, 0, -arm_t]) linear_extrude(arm_t) difference() {
        for (i = [0 : len(arm_r) - 2]) hull() {
            translate(arm_r[i]) circle(d = arm_r_width);
            translate(arm_r[i + 1]) circle(d = arm_r_width);
        }
        shield_full2d(); polygon(hand_r);
    }
}
module hand_l() { pins(pins_hand_l, 0); translate([0, 0, -hand_t]) grooved(hand_t) polygon(hand_l); }
module hand_r() { pins(pins_hand_r, -shield_t); translate([0, 0, -shield_t - hand_t]) grooved(hand_t) polygon(hand_r); }  // 盾の上に重なる

// 前面パーツは正面を下にして刷る（ピンが上を向く）
module face_down() { rotate([180, 0, 0]) children(); }

// ---- 出力 ----
BLACK = "#1c1c1e"; WHITE = "#f4f4f2"; MAGENTA = "#ec008c";
mirror([0, 0, 1]) {
if (part == "all") {
    color(BLACK) box();
    color(BLACK) lid();
    color(MAGENTA) shield();
    color(BLACK) rim();
    color(WHITE) legs();
    color(MAGENTA) feet();
    color(WHITE) arm_l();
    color(WHITE) arm_r();
    color(MAGENTA) hand_l();
    color(MAGENTA) hand_r();
    %translate([-phone.x / 2, -phone.y / 2, front_t + clr]) cube(phone);  // 6 Pro（参考）
}
else if (part == "box")    box();
else if (part == "lid")    lid();
else if (part == "shield") face_down() shield();
else if (part == "rim")    rim();  // 裏を下、斜面を上にして刷る
else if (part == "legs")   face_down() legs();
else if (part == "feet")   face_down() feet();
else if (part == "arm_l")  face_down() arm_l();
else if (part == "arm_r")  face_down() arm_r();
else if (part == "hand_l") face_down() hand_l();
else if (part == "hand_r") face_down() hand_r();
}
