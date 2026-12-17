/* 太阳谷农场 · 分区农场主场景（1800×1120 原创内联 SVG，墨线绘本风）
 * 由 app.js 注入农场区作为整幅背景；动物由页面按“各自的窝”叠加上去。
 * 动效挂点：.sun-rays（太阳光芒）、.cloud.cloud--1..4（云）、
 * .windmill-blades（风车叶片）、.butterfly.butterfly--1/2（蝴蝶）。
 * 场景分区：左侧牧场、左下菜园、中下泥坑、中央谷仓与草垛、右侧鸡舍、右下池塘、
 * 右下角花丛、最右林边与大树。天空透明，由页面 CSS 渐变提供。
 */
(function () {
  'use strict';

  window.FARM_SCENE_ART = `
<svg class="farm-art-svg" viewBox="0 0 1800 1120" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs>
    <!-- 蓬松云朵（局部坐标约 0..212 × -10..84） -->
    <g id="farm-art-cloud">
      <path d="M 22 84 C 8 84 0 74 2 62 C 4 50 16 44 28 46 C 26 30 40 18 58 20 C 62 4 82 -4 100 4 C 112 -10 138 -8 150 6 C 170 0 190 12 192 32 C 206 36 212 52 206 64 C 202 78 190 84 176 84 Z" fill="#FFFDF6" stroke="#3E2C21" stroke-width="7.5" stroke-linejoin="round"/>
      <path d="M 40 73 C 78 69 128 69 164 73" fill="none" stroke="#EBE0CD" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M 156 54 C 164 49 174 51 180 58" fill="none" stroke="#EBE0CD" stroke-width="5" stroke-linecap="round"/>
    </g>
    <!-- 栅栏尖桩（局部坐标 20×62） -->
    <g id="farm-art-picket">
      <path d="M 0 62 V 17 L 10 0 L 20 17 V 62 Z" fill="#FFF6E2" stroke="#3E2C21" stroke-width="7" stroke-linejoin="round"/>
      <path d="M 10 13 V 54" stroke="#E8D5AF" stroke-width="3.2" stroke-linecap="round"/>
    </g>
    <!-- 向日葵（花心在 0,0，茎向下到 y≈112） -->
    <g id="farm-art-sunflower">
      <path d="M 0 12 C -5 42 -2 76 4 112" fill="none" stroke="#3E2C21" stroke-width="9" stroke-linecap="round"/>
      <path d="M 0 12 C -5 42 -2 76 4 112" fill="none" stroke="#6FA65A" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="-18" cy="46" rx="16" ry="8.5" transform="rotate(-30 -18 46)" fill="#82B964" stroke="#3E2C21" stroke-width="4.5"/>
      <ellipse cx="20" cy="70" rx="16" ry="8.5" transform="rotate(28 20 70)" fill="#82B964" stroke="#3E2C21" stroke-width="4.5"/>
      <ellipse cx="-15" cy="92" rx="13" ry="7" transform="rotate(-24 -15 92)" fill="#82B964" stroke="#3E2C21" stroke-width="4.5"/>
      <g fill="#F7C948" stroke="#3E2C21" stroke-width="4.2">
        <ellipse cx="0" cy="-23" rx="8" ry="14.5"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(30)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(60)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(90)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(120)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(150)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(180)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(210)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(240)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(270)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(300)"/>
        <ellipse cx="0" cy="-23" rx="8" ry="14.5" transform="rotate(330)"/>
      </g>
      <circle cx="0" cy="0" r="15.5" fill="#99633C" stroke="#3E2C21" stroke-width="5.5"/>
      <circle cx="-4.8" cy="-2.4" r="2" fill="#3E2C21"/>
      <circle cx="4.8" cy="-2.4" r="2" fill="#3E2C21"/>
      <path d="M -4.6 3.6 Q 0 7.8 4.6 3.6" fill="none" stroke="#3E2C21" stroke-width="2.8" stroke-linecap="round"/>
      <ellipse cx="-8.4" cy="3.6" rx="2.6" ry="1.7" fill="#E8A08A" opacity="0.7"/>
      <ellipse cx="8.4" cy="3.6" rx="2.6" ry="1.7" fill="#E8A08A" opacity="0.7"/>
    </g>
    <!-- 小雏菊（花心在 0,0，茎向下） -->
    <g id="farm-art-daisy">
      <path d="M 0 5 C -2 18 -2 30 1 44" fill="none" stroke="#3E2C21" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M 0 5 C -2 18 -2 30 1 44" fill="none" stroke="#6FA65A" stroke-width="3.4" stroke-linecap="round"/>
      <ellipse cx="-10" cy="27" rx="9" ry="4.5" transform="rotate(-28 -10 27)" fill="#82B964" stroke="#3E2C21" stroke-width="3.2"/>
      <ellipse cx="11" cy="36" rx="9" ry="4.5" transform="rotate(26 11 36)" fill="#82B964" stroke="#3E2C21" stroke-width="3.2"/>
      <g fill="#FFFDF5" stroke="#3E2C21" stroke-width="3.2">
        <ellipse cx="0" cy="-10" rx="5.4" ry="8.6"/>
        <ellipse cx="0" cy="-10" rx="5.4" ry="8.6" transform="rotate(45)"/>
        <ellipse cx="0" cy="-10" rx="5.4" ry="8.6" transform="rotate(90)"/>
        <ellipse cx="0" cy="-10" rx="5.4" ry="8.6" transform="rotate(135)"/>
        <ellipse cx="0" cy="-10" rx="5.4" ry="8.6" transform="rotate(180)"/>
        <ellipse cx="0" cy="-10" rx="5.4" ry="8.6" transform="rotate(225)"/>
        <ellipse cx="0" cy="-10" rx="5.4" ry="8.6" transform="rotate(270)"/>
        <ellipse cx="0" cy="-10" rx="5.4" ry="8.6" transform="rotate(315)"/>
      </g>
      <circle cx="0" cy="0" r="6.2" fill="#F7C948" stroke="#3E2C21" stroke-width="3.4"/>
    </g>
    <!-- 小草簇（根部在 0,0） -->
    <g id="farm-art-tuft">
      <path d="M 0 0 C -3 -12 -9 -18 -15 -23 M 0 0 C 0 -14 2 -22 5 -29 M 0 0 C 5 -12 12 -17 18 -20" fill="none" stroke="#4F7C40" stroke-width="5.5" stroke-linecap="round"/>
    </g>
    <linearGradient id="farm-pond-water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#B9E8F0"/>
      <stop offset="0.55" stop-color="#93D4E4"/>
      <stop offset="1" stop-color="#78C1D8"/>
    </linearGradient>
    <linearGradient id="farm-soil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C79A69"/>
      <stop offset="1" stop-color="#A9794C"/>
    </linearGradient>
    <radialGradient id="farm-hay-glow" cx="50%" cy="42%" r="60%">
      <stop offset="0" stop-color="#FCE49B"/>
      <stop offset="1" stop-color="#EBC05C"/>
    </radialGradient>
  </defs>

  <g stroke-linecap="round" stroke-linejoin="round">

    <!-- ======== 1. 远山与远树线 ======== -->
    <path d="M -20 470 C 70 424 170 408 270 412 C 370 372 490 368 590 394 C 690 356 820 360 930 388 C 1040 358 1170 362 1280 388 C 1390 360 1540 372 1820 408 L 1820 580 L -20 580 Z" fill="#D7E8BC" stroke="#3E2C21" stroke-width="6.5"/>
    <path d="M 90 430 C 140 410 200 404 250 410 M 560 392 C 620 374 690 370 750 380 M 1220 394 C 1280 380 1340 378 1396 386 M 1480 392 C 1540 384 1590 388 1636 398" fill="none" stroke="#BCD9A1" stroke-width="6" opacity="0.85"/>
    <path d="M -20 502 C 100 462 220 456 330 470 C 440 438 560 442 670 464 C 790 434 910 438 1020 462 C 1140 436 1280 442 1400 466 C 1520 442 1660 452 1820 480 L 1820 620 L -20 620 Z" fill="#C6E0A8" stroke="#3E2C21" stroke-width="6.5"/>
    <g fill="#A6CE86" stroke="#3E2C21" stroke-width="6">
      <circle cx="520" cy="448" r="17"/>
      <circle cx="544" cy="434" r="23"/>
      <circle cx="570" cy="448" r="16"/>
      <circle cx="640" cy="454" r="15"/>
      <circle cx="662" cy="442" r="21"/>
      <circle cx="686" cy="456" r="14"/>
      <circle cx="1102" cy="448" r="17"/>
      <circle cx="1128" cy="434" r="23"/>
      <circle cx="1154" cy="448" r="16"/>
      <circle cx="1210" cy="460" r="14"/>
      <circle cx="1232" cy="448" r="20"/>
      <circle cx="1488" cy="450" r="17"/>
      <circle cx="1512" cy="438" r="22"/>
      <circle cx="1538" cy="452" r="15"/>
    </g>

    <!-- ======== 2. 太阳、飞鸟、星点 ======== -->
    <g>
      <circle cx="1602" cy="136" r="106" fill="#FFE9A8" opacity="0.5"/>
      <g class="sun-rays" fill="none" stroke="#F2B23A" stroke-width="10">
        <line x1="1716" y1="136" x2="1744" y2="136"/>
        <line x1="1701" y1="193" x2="1725" y2="207"/>
        <line x1="1660" y1="236" x2="1674" y2="260"/>
        <line x1="1602" y1="250" x2="1602" y2="278"/>
        <line x1="1544" y1="236" x2="1530" y2="260"/>
        <line x1="1503" y1="193" x2="1479" y2="207"/>
        <line x1="1488" y1="136" x2="1460" y2="136"/>
        <line x1="1503" y1="79" x2="1479" y2="65"/>
        <line x1="1544" y1="36" x2="1530" y2="12"/>
        <line x1="1602" y1="22" x2="1602" y2="-6"/>
        <line x1="1660" y1="36" x2="1674" y2="12"/>
        <line x1="1701" y1="79" x2="1725" y2="65"/>
      </g>
      <circle cx="1602" cy="136" r="80" fill="#FFD35C" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 1548 100 C 1564 74 1588 60 1616 55" fill="none" stroke="#FFF0B8" stroke-width="10" opacity="0.8"/>
      <circle cx="1572" cy="126" r="6.5" fill="#3E2C21"/>
      <circle cx="1632" cy="126" r="6.5" fill="#3E2C21"/>
      <circle cx="1574.2" cy="123.6" r="2.2" fill="#FFFDF6"/>
      <circle cx="1634.2" cy="123.6" r="2.2" fill="#FFFDF6"/>
      <path d="M 1576 154 Q 1602 178 1628 154" fill="none" stroke="#3E2C21" stroke-width="7.5"/>
      <ellipse cx="1552" cy="154" rx="11" ry="7" fill="#F09080" opacity="0.65"/>
      <ellipse cx="1652" cy="154" rx="11" ry="7" fill="#F09080" opacity="0.65"/>
    </g>
    <g fill="none" stroke="#3E2C21" stroke-width="5" opacity="0.82">
      <path d="M 700 170 Q 710 158 720 168 Q 730 156 742 164"/>
      <path d="M 764 144 Q 772 136 780 142 Q 788 134 796 140"/>
      <path d="M 676 198 Q 684 190 692 196 Q 700 189 708 196"/>
      <path d="M 812 174 Q 818 168 824 173 Q 830 167 836 172"/>
    </g>
    <g fill="#E9A93A" opacity="0.9">
      <path d="M 1076 60 c 1.8 7.6 4.6 10.4 12.2 12.2 c -7.6 1.8 -10.4 4.6 -12.2 12.2 c -1.8 -7.6 -4.6 -10.4 -12.2 -12.2 c 7.6 -1.8 10.4 -4.6 12.2 -12.2 Z"/>
      <path d="M 1396 214 c 1.5 6.4 3.8 8.7 10.2 10.2 c -6.4 1.5 -8.7 3.8 -10.2 10.2 c -1.5 -6.4 -3.8 -8.7 -10.2 -10.2 c 6.4 -1.5 8.7 -3.8 10.2 -10.2 Z"/>
      <path d="M 886 92 c 1.4 6 3.6 8.2 9.6 9.6 c -6 1.4 -8.2 3.6 -9.6 9.6 c -1.4 -6 -3.6 -8.2 -9.6 -9.6 c 6 -1.4 8.2 -3.6 9.6 -9.6 Z"/>
      <circle cx="414" cy="46" r="4"/>
      <circle cx="1204" cy="30" r="3.5"/>
      <circle cx="788" cy="62" r="3"/>
    </g>

    <!-- ======== 3. 云朵 ======== -->
    <g class="cloud cloud--1"><use href="#farm-art-cloud" transform="translate(64 54) scale(1.14)"/></g>
    <g class="cloud cloud--2"><use href="#farm-art-cloud" transform="translate(420 38) scale(0.8)"/></g>
    <g class="cloud cloud--3"><use href="#farm-art-cloud" transform="translate(858 78) scale(0.74)"/></g>
    <g class="cloud cloud--4"><use href="#farm-art-cloud" transform="translate(1194 26) scale(0.6)"/></g>

    <!-- ======== 4. 中景草地与前景草坡 ======== -->
    <path d="M -20 486 C 110 456 250 460 390 476 C 530 446 690 450 830 472 C 960 444 1110 448 1250 468 C 1390 444 1560 452 1820 482 L 1820 1120 L -20 1120 Z" fill="#A9D37F" stroke="#3E2C21" stroke-width="7"/>
    <path d="M 84 530 C 142 518 200 518 252 526 M 1096 526 C 1150 516 1210 518 1258 526 M 1340 512 C 1400 502 1460 504 1510 514" fill="none" stroke="#BBE08F" stroke-width="7" opacity="0.75"/>
    <path d="M -20 702 C 140 662 320 666 500 688 C 680 656 880 660 1060 682 C 1240 654 1460 666 1820 696 L 1820 1120 L -20 1120 Z" fill="#96C873" stroke="#3E2C21" stroke-width="7"/>
    <path d="M 60 730 C 150 702 268 700 370 718 M 640 700 C 720 684 820 684 900 700 M 1240 702 C 1330 688 1440 692 1540 708" fill="none" stroke="#B3DB8B" stroke-width="9" opacity="0.7"/>
    <path d="M -20 888 C 160 852 360 858 540 886 C 740 854 960 860 1160 888 C 1320 866 1500 874 1820 896 L 1820 1120 L -20 1120 Z" fill="#7FB65D"/>
    <path d="M 70 916 C 200 896 350 900 490 918 M 1240 922 C 1360 906 1480 910 1580 924" fill="none" stroke="#A3D17E" stroke-width="8" opacity="0.55"/>

    <!-- ======== 5. 左侧大树 ======== -->
    <g>
      <ellipse cx="72" cy="704" rx="54" ry="9" fill="#7DB45D" opacity="0.6"/>
      <path d="M 38 706 C 40 654 44 602 48 552 L 92 552 C 94 602 98 654 100 706 Z" fill="#A17047" stroke="#3E2C21" stroke-width="8.5"/>
      <path d="M 66 568 C 66 606 64 650 64 694" fill="none" stroke="#C08A5C" stroke-width="6" opacity="0.8"/>
      <circle cx="46" cy="506" r="54" fill="#7CB25F" stroke="#3E2C21" stroke-width="8.5"/>
      <circle cx="96" cy="540" r="38" fill="#85BC67" stroke="#3E2C21" stroke-width="8.5"/>
      <circle cx="6" cy="556" r="40" fill="#76AA59" stroke="#3E2C21" stroke-width="8.5"/>
      <circle cx="72" cy="462" r="34" fill="#85BC67" stroke="#3E2C21" stroke-width="8.5"/>
      <path d="M 30 474 C 42 462 58 456 74 458 M 92 526 C 106 520 118 522 128 530" fill="none" stroke="#A7D58A" stroke-width="7"/>
      <circle cx="102" cy="532" r="7.5" fill="#E85A44" stroke="#3E2C21" stroke-width="4.5"/>
      <circle cx="26" cy="570" r="7" fill="#E85A44" stroke="#3E2C21" stroke-width="4.5"/>
      <circle cx="68" cy="486" r="6.5" fill="#E85A44" stroke="#3E2C21" stroke-width="4.5"/>
    </g>

    <!-- ======== 6. 右侧大树与树桩（林边） ======== -->
    <g>
      <ellipse cx="1724" cy="852" rx="84" ry="12" fill="#7DB45D" opacity="0.55"/>
      <path d="M 1692 858 C 1694 782 1698 692 1702 600 L 1768 600 C 1770 692 1776 782 1780 858 Z" fill="#A17047" stroke="#3E2C21" stroke-width="9"/>
      <path d="M 1728 622 C 1728 692 1724 772 1722 842" fill="none" stroke="#C08A5C" stroke-width="7" opacity="0.8"/>
      <circle cx="1700" cy="476" r="72" fill="#7CB25F" stroke="#3E2C21" stroke-width="8.5"/>
      <circle cx="1768" cy="512" r="54" fill="#85BC67" stroke="#3E2C21" stroke-width="8.5"/>
      <circle cx="1638" cy="528" r="58" fill="#76AA59" stroke="#3E2C21" stroke-width="8.5"/>
      <circle cx="1730" cy="414" r="46" fill="#85BC67" stroke="#3E2C21" stroke-width="8.5"/>
      <circle cx="1800" cy="466" r="40" fill="#7CB25F" stroke="#3E2C21" stroke-width="8.5"/>
      <circle cx="1622" cy="592" r="34" fill="#7CB25F" stroke="#3E2C21" stroke-width="8.5"/>
      <path d="M 1668 438 C 1682 426 1700 420 1718 424 M 1748 488 C 1762 480 1778 482 1790 490" fill="none" stroke="#A7D58A" stroke-width="7"/>
      <circle cx="1676" cy="486" r="7.5" fill="#E85A44" stroke="#3E2C21" stroke-width="4.5"/>
      <circle cx="1734" cy="524" r="7" fill="#E85A44" stroke="#3E2C21" stroke-width="4.5"/>
      <circle cx="1762" cy="470" r="6.5" fill="#E85A44" stroke="#3E2C21" stroke-width="4.5"/>
    </g>
    <g>
      <ellipse cx="1588" cy="868" rx="38" ry="8" fill="#7DB45D" opacity="0.6"/>
      <path d="M 1558 864 C 1560 844 1564 830 1566 818 L 1608 818 C 1610 830 1614 846 1618 864 Z" fill="#B07A48" stroke="#3E2C21" stroke-width="7"/>
      <ellipse cx="1587" cy="818" rx="26" ry="10" fill="#D9A56C" stroke="#3E2C21" stroke-width="6"/>
      <path d="M 1577 818 C 1581 812 1592 812 1596 818" fill="none" stroke="#8F6238" stroke-width="4"/>
      <path d="M 1616 852 C 1632 846 1646 848 1658 856" fill="none" stroke="#3E2C21" stroke-width="7"/>
      <path d="M 1616 852 C 1632 846 1646 848 1658 856" fill="none" stroke="#B07A48" stroke-width="3.5"/>
    </g>

    <!-- ======== 7. 风车 ======== -->
    <g>
      <path d="M 132 636 L 175 372 L 279 372 L 322 636 Z" fill="#F8E4BA" stroke="#3E2C21" stroke-width="9"/>
      <path d="M 190 390 C 180 462 164 562 152 626" fill="none" stroke="#FFF6E2" stroke-width="9" opacity="0.7"/>
      <rect x="124" y="620" width="206" height="20" rx="6" fill="#EAD3A4" stroke="#3E2C21" stroke-width="8"/>
      <rect x="200" y="488" width="54" height="48" rx="9" fill="#FFF3D8" stroke="#3E2C21" stroke-width="7.5"/>
      <rect x="207" y="494" width="40" height="36" rx="5" fill="#BDE6EC" stroke="#3E2C21" stroke-width="5.5"/>
      <path d="M 227 494 V 530 M 207 512 H 247" fill="none" stroke="#3E2C21" stroke-width="4.5"/>
      <rect x="194" y="538" width="66" height="10" rx="5" fill="#FFF6E2" stroke="#3E2C21" stroke-width="5.5"/>
      <path d="M 190 636 V 602 A 37 37 0 0 1 264 602 V 636 Z" fill="#FFF3D8" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 201 636 V 604 A 27 27 0 0 1 255 604 V 636 Z" fill="#A66A3F" stroke="#3E2C21" stroke-width="6.5"/>
      <path d="M 219 602 V 634 M 237 602 V 634" fill="none" stroke="#7C4A2D" stroke-width="4" opacity="0.7"/>
      <circle cx="243" cy="626" r="4.5" fill="#F7C948" stroke="#3E2C21" stroke-width="3.5"/>
      <path d="M 160 380 C 160 344 190 320 227 312 C 264 320 294 344 294 380 Z" fill="#E85A44" stroke="#3E2C21" stroke-width="9"/>
      <path d="M 188 358 C 196 338 212 324 232 318" fill="none" stroke="#F9B3A2" stroke-width="7"/>
      <g class="windmill-blades">
        <g transform="rotate(0 227 342)">
          <line x1="227" y1="342" x2="227" y2="222" stroke="#3E2C21" stroke-width="9"/>
          <rect x="197" y="214" width="60" height="93" rx="22" fill="#FFF3D8" stroke="#3E2C21" stroke-width="8"/>
          <rect x="197" y="214" width="60" height="36" rx="18" fill="#E85A44" stroke="#3E2C21" stroke-width="8"/>
          <path d="M 206 270 H 248 M 206 289 H 248 M 227 253 V 295" fill="none" stroke="#3E2C21" stroke-width="4.5" opacity="0.5"/>
        </g>
        <g transform="rotate(90 227 342)">
          <line x1="227" y1="342" x2="227" y2="222" stroke="#3E2C21" stroke-width="9"/>
          <rect x="197" y="214" width="60" height="93" rx="22" fill="#FFF3D8" stroke="#3E2C21" stroke-width="8"/>
          <rect x="197" y="214" width="60" height="36" rx="18" fill="#F7C948" stroke="#3E2C21" stroke-width="8"/>
          <path d="M 206 270 H 248 M 206 289 H 248 M 227 253 V 295" fill="none" stroke="#3E2C21" stroke-width="4.5" opacity="0.5"/>
        </g>
        <g transform="rotate(180 227 342)">
          <line x1="227" y1="342" x2="227" y2="222" stroke="#3E2C21" stroke-width="9"/>
          <rect x="197" y="214" width="60" height="93" rx="22" fill="#FFF3D8" stroke="#3E2C21" stroke-width="8"/>
          <rect x="197" y="214" width="60" height="36" rx="18" fill="#E85A44" stroke="#3E2C21" stroke-width="8"/>
          <path d="M 206 270 H 248 M 206 289 H 248 M 227 253 V 295" fill="none" stroke="#3E2C21" stroke-width="4.5" opacity="0.5"/>
        </g>
        <g transform="rotate(270 227 342)">
          <line x1="227" y1="342" x2="227" y2="222" stroke="#3E2C21" stroke-width="9"/>
          <rect x="197" y="214" width="60" height="93" rx="22" fill="#FFF3D8" stroke="#3E2C21" stroke-width="8"/>
          <rect x="197" y="214" width="60" height="36" rx="18" fill="#F7C948" stroke="#3E2C21" stroke-width="8"/>
          <path d="M 206 270 H 248 M 206 289 H 248 M 227 253 V 295" fill="none" stroke="#3E2C21" stroke-width="4.5" opacity="0.5"/>
        </g>
      </g>
      <circle cx="227" cy="342" r="27" fill="#F7C948" stroke="#3E2C21" stroke-width="8"/>
      <circle cx="227" cy="342" r="13" fill="#FFE08A" stroke="#3E2C21" stroke-width="5"/>
      <circle cx="227" cy="342" r="4" fill="#3E2C21"/>
      <path d="M 210 331 C 215 325 222 321 230 320" fill="none" stroke="#FFF0B8" stroke-width="5"/>
    </g>

    <!-- ======== 8. 背景木栅栏（左段 / 右段） ======== -->
    <g fill="#FFF6E2" stroke="#3E2C21" stroke-width="7">
      <rect x="-12" y="666" width="792" height="13" rx="6.5"/>
      <rect x="-12" y="692" width="792" height="13" rx="6.5"/>
      <rect x="1400" y="666" width="420" height="13" rx="6.5"/>
      <rect x="1400" y="692" width="420" height="13" rx="6.5"/>
    </g>
    <g>
      <use href="#farm-art-picket" transform="translate(6 646)"/>
      <use href="#farm-art-picket" transform="translate(44 646)"/>
      <use href="#farm-art-picket" transform="translate(82 646)"/>
      <use href="#farm-art-picket" transform="translate(120 646)"/>
      <use href="#farm-art-picket" transform="translate(158 646)"/>
      <use href="#farm-art-picket" transform="translate(196 646)"/>
      <use href="#farm-art-picket" transform="translate(234 646)"/>
      <use href="#farm-art-picket" transform="translate(272 646)"/>
      <use href="#farm-art-picket" transform="translate(310 646)"/>
      <use href="#farm-art-picket" transform="translate(348 646)"/>
      <use href="#farm-art-picket" transform="translate(386 646)"/>
      <use href="#farm-art-picket" transform="translate(424 646)"/>
      <use href="#farm-art-picket" transform="translate(462 646)"/>
      <use href="#farm-art-picket" transform="translate(500 646)"/>
      <use href="#farm-art-picket" transform="translate(538 646)"/>
      <use href="#farm-art-picket" transform="translate(576 646)"/>
      <use href="#farm-art-picket" transform="translate(614 646)"/>
      <use href="#farm-art-picket" transform="translate(652 646)"/>
      <use href="#farm-art-picket" transform="translate(690 646)"/>
      <use href="#farm-art-picket" transform="translate(728 646)"/>
      <use href="#farm-art-picket" transform="translate(1406 646)"/>
      <use href="#farm-art-picket" transform="translate(1444 646)"/>
      <use href="#farm-art-picket" transform="translate(1482 646)"/>
      <use href="#farm-art-picket" transform="translate(1520 646)"/>
      <use href="#farm-art-picket" transform="translate(1558 646)"/>
      <use href="#farm-art-picket" transform="translate(1596 646)"/>
      <use href="#farm-art-picket" transform="translate(1634 646)"/>
      <use href="#farm-art-picket" transform="translate(1672 646)"/>
      <use href="#farm-art-picket" transform="translate(1710 646)"/>
      <use href="#farm-art-picket" transform="translate(1748 646)"/>
      <use href="#farm-art-picket" transform="translate(1786 646)"/>
    </g>

    <!-- ======== 9. 小路（谷仓门口 → 画面底中） ======== -->
    <path d="M 892 626 C 872 700 844 790 840 870 C 836 950 828 1040 820 1120 L 1006 1120 C 996 1040 990 950 990 870 C 990 790 1010 700 1004 626 Z" fill="#F2D7A2" stroke="#3E2C21" stroke-width="7"/>
    <path d="M 930 634 C 918 710 894 800 892 880 C 890 960 886 1030 880 1112" fill="none" stroke="#FAE8C2" stroke-width="24" opacity="0.6"/>
    <path d="M 976 634 C 984 700 968 790 964 870 C 962 950 962 1030 958 1112" fill="none" stroke="#E4C58E" stroke-width="11" opacity="0.65"/>
    <g fill="#E8C995" stroke="#3E2C21" stroke-width="4.5">
      <ellipse cx="930" cy="668" rx="15" ry="6.5"/>
      <ellipse cx="902" cy="716" rx="12" ry="5.5"/>
      <ellipse cx="938" cy="758" rx="16" ry="6.5"/>
      <ellipse cx="896" cy="804" rx="14" ry="6"/>
      <ellipse cx="880" cy="860" rx="15" ry="6.5"/>
      <ellipse cx="908" cy="916" rx="13" ry="5.5"/>
      <ellipse cx="864" cy="962" rx="15" ry="6.5"/>
      <ellipse cx="892" cy="1030" rx="14" ry="6"/>
      <ellipse cx="858" cy="1082" rx="15" ry="6.5"/>
      <ellipse cx="948" cy="980" rx="12" ry="5.5"/>
      <ellipse cx="932" cy="1076" rx="14" ry="6"/>
      <ellipse cx="916" cy="700" rx="7" ry="3.5"/>
    </g>
    <g fill="#E8C995">
      <ellipse cx="884" cy="744" rx="5" ry="2.6"/>
      <ellipse cx="876" cy="900" rx="6" ry="3"/>
      <ellipse cx="850" cy="1012" rx="6" ry="3"/>
      <ellipse cx="912" cy="1082" rx="5" ry="2.6"/>
    </g>

    <!-- ======== 10. 池塘（右下） ======== -->
    <g>
      <path d="M 1392 950 C 1418 880 1500 842 1602 846 C 1694 850 1784 880 1792 954 C 1800 1030 1736 1084 1632 1094 C 1530 1104 1442 1088 1402 1044 C 1370 1008 1376 976 1392 950 Z" fill="#E7D3A8" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 1418 960 C 1442 898 1514 866 1604 870 C 1684 874 1762 902 1768 962 C 1774 1022 1720 1064 1630 1074 C 1542 1084 1462 1068 1428 1032 C 1400 1002 1404 978 1418 960 Z" fill="url(#farm-pond-water)" stroke="#3E2C21" stroke-width="7"/>
      <path d="M 1468 922 C 1510 894 1560 886 1610 888" fill="none" stroke="#E9FAFD" stroke-width="8" opacity="0.8"/>
      <path d="M 1542 1042 C 1592 1054 1650 1050 1700 1030" fill="none" stroke="#6FB9CE" stroke-width="6" opacity="0.55"/>
      <path d="M 1672 900 C 1690 892 1712 892 1730 900" fill="none" stroke="#E4F7FB" stroke-width="6" opacity="0.8"/>
      <path d="M 1500 1018 C 1512 1012 1526 1012 1538 1016" fill="none" stroke="#E4F7FB" stroke-width="5" opacity="0.75"/>
      <!-- 荷叶与花 -->
      <g>
        <ellipse cx="1512" cy="950" rx="34" ry="12" fill="#7CB25F" stroke="#3E2C21" stroke-width="5"/>
        <path d="M 1492 950 Q 1512 956 1532 948" fill="none" stroke="#4F7C40" stroke-width="3.2"/>
        <ellipse cx="1602" cy="1024" rx="30" ry="11" fill="#85BC67" stroke="#3E2C21" stroke-width="5"/>
        <path d="M 1582 1024 Q 1602 1030 1622 1022" fill="none" stroke="#4F7C40" stroke-width="3"/>
        <ellipse cx="1686" cy="944" rx="38" ry="14" fill="#7CB25F" stroke="#3E2C21" stroke-width="5.5"/>
        <path d="M 1662 944 Q 1686 952 1710 942" fill="none" stroke="#4F7C40" stroke-width="3.2"/>
        <circle cx="1674" cy="936" r="6" fill="#F6B4C4" stroke="#3E2C21" stroke-width="3.2"/>
        <circle cx="1688" cy="934" r="6.5" fill="#FBD5DE" stroke="#3E2C21" stroke-width="3.2"/>
        <circle cx="1682" cy="927" r="4.5" fill="#FFF3D8" stroke="#3E2C21" stroke-width="3"/>
        <ellipse cx="1734" cy="1008" rx="26" ry="9.5" fill="#85BC67" stroke="#3E2C21" stroke-width="4.5"/>
        <path d="M 1718 1008 Q 1734 1014 1750 1006" fill="none" stroke="#4F7C40" stroke-width="2.8"/>
      </g>
      <!-- 岸边石头 -->
      <ellipse cx="1416" cy="1006" rx="30" ry="14" fill="#D9C7A6" stroke="#3E2C21" stroke-width="5.5"/>
      <path d="M 1402 1002 Q 1412 994 1424 996" fill="none" stroke="#F3E7D0" stroke-width="4"/>
      <!-- 香蒲/芦苇 -->
      <g fill="none" stroke="#3E2C21" stroke-width="6">
        <path d="M 1738 934 C 1736 902 1736 878 1740 854"/>
        <path d="M 1754 938 C 1750 902 1750 872 1754 846"/>
        <path d="M 1770 940 C 1768 910 1768 890 1772 868"/>
        <path d="M 1722 930 C 1720 904 1720 886 1724 866"/>
      </g>
      <g fill="none" stroke="#6FA65A" stroke-width="3.4">
        <path d="M 1738 934 C 1736 902 1736 878 1740 854"/>
        <path d="M 1754 938 C 1750 902 1750 872 1754 846"/>
        <path d="M 1770 940 C 1768 910 1768 890 1772 868"/>
        <path d="M 1722 930 C 1720 904 1720 886 1724 866"/>
      </g>
      <ellipse cx="1754" cy="846" rx="7" ry="15" fill="#9A6B43" stroke="#3E2C21" stroke-width="5"/>
      <ellipse cx="1772" cy="868" rx="6.5" ry="14" fill="#9A6B43" stroke="#3E2C21" stroke-width="5"/>
      <ellipse cx="1724" cy="866" rx="6" ry="13" fill="#9A6B43" stroke="#3E2C21" stroke-width="5"/>
    </g>

    <!-- ======== 11. 菜园（左下） ======== -->
    <g>
      <path d="M 52 950 C 100 922 300 920 370 946 C 392 986 390 1054 372 1092 C 300 1112 124 1112 58 1092 C 34 1052 34 988 52 950 Z" fill="url(#farm-soil)" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 74 976 C 140 958 290 958 350 976" fill="none" stroke="#8F653D" stroke-width="7" opacity="0.55"/>
      <path d="M 76 1008 C 150 994 288 994 348 1010" fill="none" stroke="#8F653D" stroke-width="7" opacity="0.45"/>
      <path d="M 72 1042 C 150 1028 292 1028 352 1044" fill="none" stroke="#8F653D" stroke-width="7" opacity="0.45"/>
      <path d="M 70 1074 C 150 1060 294 1062 354 1076" fill="none" stroke="#8F653D" stroke-width="7" opacity="0.4"/>
      <!-- 胡萝卜 -->
      <g transform="translate(98 1006)">
        <path d="M -10 0 L 10 0 L 0 28 Z" fill="#F29A4B" stroke="#3E2C21" stroke-width="5"/>
        <path d="M -10 0 C -12 -10 -8 -16 -2 -18 M 0 0 C 0 -12 4 -18 10 -20 M 10 0 C 14 -10 12 -16 8 -18" fill="none" stroke="#4F7C40" stroke-width="6"/>
      </g>
      <g transform="translate(150 996)">
        <path d="M -9 0 L 9 0 L 0 25 Z" fill="#F29A4B" stroke="#3E2C21" stroke-width="5"/>
        <path d="M -9 0 C -11 -9 -7 -14 -1 -16 M 0 0 C 0 -10 4 -15 9 -17 M 9 0 C 12 -9 10 -14 7 -16" fill="none" stroke="#4F7C40" stroke-width="5.5"/>
      </g>
      <g transform="translate(300 1002)">
        <path d="M -10 0 L 10 0 L 0 27 Z" fill="#F29A4B" stroke="#3E2C21" stroke-width="5"/>
        <path d="M -10 0 C -12 -10 -8 -16 -2 -18 M 0 0 C 0 -12 4 -18 10 -20 M 10 0 C 14 -10 12 -16 8 -18" fill="none" stroke="#4F7C40" stroke-width="6"/>
      </g>
      <g transform="translate(334 1064)">
        <path d="M -9 0 L 9 0 L 0 25 Z" fill="#F29A4B" stroke="#3E2C21" stroke-width="5"/>
        <path d="M -9 0 C -11 -9 -7 -14 -1 -16 M 0 0 C 0 -10 4 -15 9 -17 M 9 0 C 12 -9 10 -14 7 -16" fill="none" stroke="#4F7C40" stroke-width="5.5"/>
      </g>
      <!-- 卷心菜 -->
      <g>
        <circle cx="202" cy="1010" r="19" fill="#9CCB77" stroke="#3E2C21" stroke-width="5.5"/>
        <circle cx="194" cy="1004" r="12" fill="#B7DD9A" stroke="#3E2C21" stroke-width="4"/>
        <path d="M 190 1014 C 198 1006 208 1004 218 1008" fill="none" stroke="#4F7C40" stroke-width="3.5"/>
        <circle cx="236" cy="1018" r="15" fill="#8DC26B" stroke="#3E2C21" stroke-width="5"/>
      </g>
      <g>
        <circle cx="86" cy="1062" r="17" fill="#9CCB77" stroke="#3E2C21" stroke-width="5.5"/>
        <circle cx="79" cy="1056" r="11" fill="#B7DD9A" stroke="#3E2C21" stroke-width="4"/>
        <path d="M 75 1064 C 83 1058 92 1056 100 1060" fill="none" stroke="#4F7C40" stroke-width="3.2"/>
      </g>
      <!-- 红萝卜 / 小番茄 -->
      <g>
        <circle cx="262" cy="1010" r="14" fill="#F0806B" stroke="#3E2C21" stroke-width="5"/>
        <path d="M 262 996 C 260 986 264 980 270 976 M 262 996 C 268 990 274 990 280 992" fill="none" stroke="#4F7C40" stroke-width="5"/>
        <circle cx="120" cy="1078" r="13" fill="#F29A4B" stroke="#3E2C21" stroke-width="4.5"/>
        <path d="M 120 1065 C 118 1058 122 1054 128 1052" fill="none" stroke="#4F7C40" stroke-width="4.5"/>
      </g>
      <!-- 生菜 -->
      <g transform="translate(176 1066)">
        <ellipse cx="0" cy="0" rx="18" ry="13" fill="#B7DD9A" stroke="#3E2C21" stroke-width="4.5"/>
        <path d="M -13 -2 C -4 -11 5 -11 13 -2" fill="none" stroke="#6FA65A" stroke-width="4"/>
        <ellipse cx="4" cy="-8" rx="9" ry="6" fill="#D0EBB6" stroke="#3E2C21" stroke-width="3.4"/>
      </g>
      <!-- 菜园小木牌 -->
      <g transform="translate(350 886)">
        <rect x="-6" y="18" width="12" height="64" rx="5" fill="#B07A48" stroke="#3E2C21" stroke-width="5.5"/>
        <rect x="-48" y="-20" width="96" height="38" rx="11" fill="#FFF3D8" stroke="#3E2C21" stroke-width="6"/>
        <circle cx="-36" cy="-11" r="2.6" fill="#3E2C21"/>
        <circle cx="36" cy="-11" r="2.6" fill="#3E2C21"/>
        <text x="0" y="8" text-anchor="middle" font-size="21" font-weight="800" fill="#5B3B26" font-family="'Microsoft YaHei','PingFang SC',sans-serif" letter-spacing="1">小菜园</text>
      </g>
    </g>

    <!-- ======== 12. 泥坑（中下） ======== -->
    <g>
      <path d="M 446 998 C 450 946 512 924 580 928 C 646 920 700 950 704 1000 C 710 1052 662 1090 582 1094 C 502 1098 440 1064 446 998 Z" fill="#B98A5A" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 478 1004 C 484 964 534 946 584 950 C 640 944 680 970 682 1010 C 686 1046 650 1070 586 1074 C 520 1078 474 1052 478 1004 Z" fill="#9E6E42" opacity="0.9"/>
      <path d="M 512 1030 C 530 1018 554 1016 574 1022 M 610 1014 C 630 1006 654 1010 670 1022" fill="none" stroke="#D9B88B" stroke-width="6" opacity="0.7"/>
      <circle cx="486" cy="978" r="8" fill="#D9B88B" opacity="0.7"/>
      <circle cx="668" cy="982" r="6" fill="#D9B88B" opacity="0.65"/>
      <circle cx="628" cy="1078" r="7" fill="#D9B88B" opacity="0.55"/>
      <!-- 泥坑小木牌 -->
      <g transform="translate(708 950)">
        <rect x="-6" y="18" width="12" height="82" rx="5" fill="#B07A48" stroke="#3E2C21" stroke-width="5.5"/>
        <rect x="-58" y="-21" width="116" height="39" rx="11" fill="#FFF3D8" stroke="#3E2C21" stroke-width="6"/>
        <circle cx="-44" cy="-11" r="2.6" fill="#3E2C21"/>
        <circle cx="44" cy="-11" r="2.6" fill="#3E2C21"/>
        <text x="0" y="8" text-anchor="middle" font-size="21" font-weight="800" fill="#5B3B26" font-family="'Microsoft YaHei','PingFang SC',sans-serif" letter-spacing="1">泥巴乐园</text>
      </g>
    </g>

    <!-- ======== 13. 花丛（右中下） ======== -->
    <g>
      <path d="M 1008 940 C 1048 912 1138 912 1180 940 C 1196 990 1190 1058 1172 1092 C 1120 1112 1044 1110 1010 1088 C 994 1044 994 978 1008 940 Z" fill="#8FBF64" stroke="#3E2C21" stroke-width="7"/>
      <path d="M 1030 964 C 1068 946 1130 946 1162 962" fill="none" stroke="#B7DD9A" stroke-width="8" opacity="0.7"/>
      <!-- 郁金香 / 小花 -->
      <g>
        <path d="M 1036 1082 C 1034 1048 1036 1018 1040 990" fill="none" stroke="#3E2C21" stroke-width="5.5"/>
        <path d="M 1036 1082 C 1034 1048 1036 1018 1040 990" fill="none" stroke="#6FA65A" stroke-width="3"/>
        <path d="M 1040 990 C 1026 984 1024 968 1032 956 C 1042 962 1046 974 1046 986 C 1052 970 1064 960 1076 960 C 1076 976 1064 988 1048 994 Z" fill="#F6B4C4" stroke="#3E2C21" stroke-width="5"/>
        <ellipse cx="1058" cy="1036" rx="13" ry="6" transform="rotate(-28 1058 1036)" fill="#82B964" stroke="#3E2C21" stroke-width="4"/>
      </g>
      <g>
        <path d="M 1076 1090 C 1076 1062 1078 1038 1080 1016" fill="none" stroke="#3E2C21" stroke-width="5.5"/>
        <path d="M 1076 1090 C 1076 1062 1078 1038 1080 1016" fill="none" stroke="#6FA65A" stroke-width="3"/>
        <path d="M 1080 1016 C 1068 1012 1062 998 1066 986 C 1078 990 1084 1000 1086 1012 C 1090 998 1100 988 1112 986 C 1112 1002 1100 1014 1086 1018 Z" fill="#F7C948" stroke="#3E2C21" stroke-width="5"/>
      </g>
      <g>
        <path d="M 1116 1084 C 1114 1058 1116 1034 1118 1012" fill="none" stroke="#3E2C21" stroke-width="5.5"/>
        <path d="M 1116 1084 C 1114 1058 1116 1034 1118 1012" fill="none" stroke="#6FA65A" stroke-width="3"/>
        <path d="M 1118 1012 C 1104 1008 1098 994 1100 982 C 1112 984 1120 994 1122 1006 C 1128 992 1140 984 1152 984 C 1150 1000 1138 1010 1124 1014 Z" fill="#F0806B" stroke="#3E2C21" stroke-width="5"/>
        <ellipse cx="1140" cy="1052" rx="13" ry="6" transform="rotate(24 1140 1052)" fill="#82B964" stroke="#3E2C21" stroke-width="4"/>
      </g>
      <g>
        <path d="M 1156 1088 C 1156 1062 1158 1040 1160 1020" fill="none" stroke="#3E2C21" stroke-width="5.5"/>
        <path d="M 1156 1088 C 1156 1062 1158 1040 1160 1020" fill="none" stroke="#6FA65A" stroke-width="3"/>
        <g transform="translate(1160 1012) scale(0.9)">
          <use href="#farm-art-daisy"/>
        </g>
      </g>
      <g>
        <path d="M 1054 1085 C 1054 1062 1056 1044 1058 1028" fill="none" stroke="#3E2C21" stroke-width="5"/>
        <g transform="translate(1058 1022) scale(0.74)">
          <use href="#farm-art-daisy"/>
        </g>
      </g>
      <!-- 花丛小木牌 -->
      <g transform="translate(1215 960)">
        <rect x="-6" y="18" width="12" height="76" rx="5" fill="#B07A48" stroke="#3E2C21" stroke-width="5.5"/>
        <rect x="-42" y="-20" width="84" height="37" rx="11" fill="#FFF3D8" stroke="#3E2C21" stroke-width="6"/>
        <circle cx="-31" cy="-11" r="2.5" fill="#3E2C21"/>
        <circle cx="31" cy="-11" r="2.5" fill="#3E2C21"/>
        <text x="0" y="8" text-anchor="middle" font-size="20" font-weight="800" fill="#5B3B26" font-family="'Microsoft YaHei','PingFang SC',sans-serif" letter-spacing="1">小花丛</text>
      </g>
    </g>

    <!-- ======== 14. 谷仓与筒仓 ======== -->
    <g>
      <!-- 筒仓 -->
      <rect x="1110" y="322" width="94" height="306" fill="#F4DB9E" stroke="#3E2C21" stroke-width="9"/>
      <path d="M 1122 326 C 1120 410 1120 510 1122 620" fill="none" stroke="#FBEECB" stroke-width="11" opacity="0.75"/>
      <path d="M 1110 382 H 1204 M 1110 470 H 1204 M 1110 558 H 1204" fill="none" stroke="#D2B36E" stroke-width="8"/>
      <path d="M 1102 324 C 1102 260 1212 260 1212 324 Z" fill="#E85A44" stroke="#3E2C21" stroke-width="9"/>
      <path d="M 1128 304 C 1134 284 1150 272 1170 266" fill="none" stroke="#F9B3A2" stroke-width="7"/>
      <circle cx="1157" cy="270" r="10" fill="#F7C948" stroke="#3E2C21" stroke-width="6"/>
      <circle cx="1157" cy="350" r="8" fill="#FFF1D0" stroke="#3E2C21" stroke-width="5"/>
      <rect x="1142" y="414" width="34" height="44" rx="7" fill="#FFF1D0" stroke="#3E2C21" stroke-width="7"/>
      <path d="M 1159 414 V 458 M 1142 436 H 1176" fill="none" stroke="#3E2C21" stroke-width="4.5"/>
    </g>
    <g>
      <!-- 风向标 -->
      <line x1="930" y1="252" x2="930" y2="190" stroke="#3E2C21" stroke-width="7"/>
      <path d="M 892 214 H 968" fill="none" stroke="#3E2C21" stroke-width="6.5"/>
      <path d="M 970 214 L 948 200 V 228 Z" fill="#F7C948" stroke="#3E2C21" stroke-width="5"/>
      <path d="M 890 214 L 912 202 V 226 Z" fill="#F7C948" stroke="#3E2C21" stroke-width="5"/>
      <path d="M 930 166 C 932 182 937 187 953 189 C 937 191 932 196 930 212 C 928 196 923 191 907 189 C 923 187 928 182 930 166 Z" fill="#F7C948" stroke="#3E2C21" stroke-width="5.5"/>
      <!-- 大屋顶 -->
      <path d="M 742 482 L 930 300 L 1118 482 Z" fill="#8E4636" stroke="#3E2C21" stroke-width="9"/>
      <path d="M 762 466 L 930 306 L 1098 466" fill="none" stroke="#F6DFB7" stroke-width="8" opacity="0.92"/>
      <g fill="none" stroke="#6F3226" stroke-width="5.5" opacity="0.8">
        <path d="M 822 434 l 8 10 M 860 396 l 8 10 M 894 360 l 8 10"/>
        <path d="M 1038 434 l -8 10 M 1000 396 l -8 10 M 966 360 l -8 10"/>
      </g>
      <!-- 仓体 -->
      <rect x="780" y="452" width="300" height="174" fill="#E85A44" stroke="#3E2C21" stroke-width="9"/>
      <path d="M 786 454 H 808 V 624 H 786 Z" fill="#F3785F" opacity="0.55"/>
      <path d="M 1052 454 H 1074 V 624 H 1052 Z" fill="#C94330" opacity="0.5"/>
      <path d="M 826 496 V 620 M 1034 496 V 620" fill="none" stroke="#3E2C21" stroke-width="4" opacity="0.18"/>
      <path d="M 782 480 H 1078" fill="none" stroke="#FFF3D8" stroke-width="8" opacity="0.92"/>
      <!-- 阁楼大开口（猫头鹰的家） -->
      <path d="M 876 474 V 396 C 876 362 902 340 933 340 C 964 340 990 362 990 396 V 474 Z" fill="#5B3A24" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 886 466 V 398 C 886 372 906 352 933 352 C 960 352 980 372 980 398 V 466" fill="none" stroke="#C98C56" stroke-width="5" opacity="0.65"/>
      <path d="M 894 466 C 902 448 912 440 924 436 M 946 466 C 952 444 964 434 976 430" fill="none" stroke="#E9B65A" stroke-width="6" opacity="0.8"/>
      <rect x="866" y="474" width="134" height="16" rx="7" fill="#F6E3BC" stroke="#3E2C21" stroke-width="7"/>
      <!-- 两侧窗 -->
      <rect x="806" y="522" width="48" height="58" rx="8" fill="#FFF3D8" stroke="#3E2C21" stroke-width="7"/>
      <rect x="813" y="529" width="34" height="44" rx="5" fill="#BDE6EC" stroke="#3E2C21" stroke-width="5.5"/>
      <path d="M 830 529 V 573 M 813 551 H 847" fill="none" stroke="#3E2C21" stroke-width="4.5"/>
      <rect x="1008" y="522" width="48" height="58" rx="8" fill="#FFF3D8" stroke="#3E2C21" stroke-width="7"/>
      <rect x="1015" y="529" width="34" height="44" rx="5" fill="#BDE6EC" stroke="#3E2C21" stroke-width="5.5"/>
      <path d="M 1032 529 V 573 M 1015 551 H 1049" fill="none" stroke="#3E2C21" stroke-width="4.5"/>
      <!-- 双开门 -->
      <rect x="890" y="500" width="114" height="126" rx="8" fill="#F6E3BC" stroke="#3E2C21" stroke-width="8"/>
      <rect x="898" y="508" width="98" height="118" fill="#FFF9EC" stroke="#3E2C21" stroke-width="7"/>
      <path d="M 947 508 V 626" fill="none" stroke="#3E2C21" stroke-width="7"/>
      <path d="M 905 516 L 941 616 M 941 516 L 905 616 M 953 516 L 989 616 M 989 516 L 953 616" fill="none" stroke="#B67A4A" stroke-width="7.5"/>
      <circle cx="939" cy="572" r="4.5" fill="#F7C948" stroke="#3E2C21" stroke-width="3.5"/>
      <circle cx="955" cy="572" r="4.5" fill="#F7C948" stroke="#3E2C21" stroke-width="3.5"/>
    </g>

    <!-- ======== 15. 鸡舍与院子（右中） ======== -->
    <g>
      <!-- 鸡舍院子矮栅栏 -->
      <g fill="#FFF6E2" stroke="#3E2C21" stroke-width="6">
        <rect x="1172" y="828" width="258" height="10" rx="5"/>
        <rect x="1172" y="850" width="258" height="10" rx="5"/>
      </g>
      <g>
        <use href="#farm-art-picket" transform="translate(1178 806) scale(1 0.76)"/>
        <use href="#farm-art-picket" transform="translate(1224 806) scale(1 0.76)"/>
        <use href="#farm-art-picket" transform="translate(1270 806) scale(1 0.76)"/>
        <use href="#farm-art-picket" transform="translate(1316 806) scale(1 0.76)"/>
        <use href="#farm-art-picket" transform="translate(1362 806) scale(1 0.76)"/>
        <use href="#farm-art-picket" transform="translate(1408 806) scale(1 0.76)"/>
      </g>
      <!-- 鸡舍屋子 -->
      <rect x="1250" y="650" width="130" height="142" fill="#F8E4BA" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 1262 660 V 784 M 1286 660 V 784 M 1344 660 V 784 M 1368 660 V 784" fill="none" stroke="#D9B87E" stroke-width="5" opacity="0.7"/>
      <path d="M 1228 660 L 1315 574 L 1402 660 Z" fill="#D9A441" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 1244 650 L 1315 582 L 1386 650" fill="none" stroke="#F5DB9D" stroke-width="7" opacity="0.8"/>
      <g fill="none" stroke="#A8762C" stroke-width="4.5" opacity="0.65">
        <path d="M 1268 634 l 8 -8 M 1296 604 l 8 -8 M 1332 602 l 8 8 M 1362 630 l 8 8"/>
      </g>
      <circle cx="1315" cy="636" r="9" fill="#FFF3D8" stroke="#3E2C21" stroke-width="5"/>
      <path d="M 1315 636 V 646" fill="none" stroke="#3E2C21" stroke-width="3"/>
      <rect x="1288" y="702" width="48" height="90" rx="8" fill="#A66A3F" stroke="#3E2C21" stroke-width="7"/>
      <path d="M 1312 702 V 792 M 1296 742 H 1328" fill="none" stroke="#7C4A2D" stroke-width="4" opacity="0.7"/>
      <rect x="1258" y="684" width="28" height="26" rx="6" fill="#FFF3D8" stroke="#3E2C21" stroke-width="6"/>
      <rect x="1263" y="689" width="18" height="16" rx="3" fill="#BDE6EC" stroke="#3E2C21" stroke-width="4"/>
      <!-- 食槽与谷粒 -->
      <path d="M 1234 790 L 1276 790 L 1270 806 L 1240 806 Z" fill="#F2CB67" stroke="#3E2C21" stroke-width="6"/>
      <g fill="#F7C948" stroke="#3E2C21" stroke-width="3">
        <circle cx="1210" cy="870" r="3.5"/>
        <circle cx="1232" cy="878" r="3"/>
        <circle cx="1368" cy="872" r="3.5"/>
        <circle cx="1392" cy="862" r="3"/>
        <circle cx="1304" cy="880" r="3"/>
      </g>
      <!-- 鸡舍小木牌 -->
      <g transform="translate(1470 704)">
        <rect x="-6" y="18" width="12" height="82" rx="5" fill="#B07A48" stroke="#3E2C21" stroke-width="5.5"/>
        <rect x="-54" y="-20" width="108" height="38" rx="11" fill="#FFF3D8" stroke="#3E2C21" stroke-width="6"/>
        <circle cx="-42" cy="-11" r="2.6" fill="#3E2C21"/>
        <circle cx="42" cy="-11" r="2.6" fill="#3E2C21"/>
        <text x="0" y="8" text-anchor="middle" font-size="21" font-weight="800" fill="#5B3B26" font-family="'Microsoft YaHei','PingFang SC',sans-serif" letter-spacing="1">咯咯鸡舍</text>
      </g>
    </g>

    <!-- ======== 16. 草垛与干草（牧场边） ======== -->
    <g>
      <ellipse cx="776" cy="838" rx="88" ry="10" fill="#7DB45D" opacity="0.5"/>
      <rect x="708" y="632" width="126" height="76" rx="14" fill="url(#farm-hay-glow)" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 720 648 V 692 M 738 642 V 696 M 756 646 V 690 M 776 640 V 694 M 796 646 V 690 M 814 644 V 692" fill="none" stroke="#C89837" stroke-width="4.5" opacity="0.8"/>
      <rect x="694" y="700" width="160" height="82" rx="16" fill="#F7D57A" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 710 714 V 768 M 730 708 V 772 M 750 712 V 766 M 772 706 V 774 M 794 712 V 766 M 814 708 V 772 M 834 714 V 768" fill="none" stroke="#C89837" stroke-width="4.5" opacity="0.8"/>
      <rect x="718" y="778" width="122" height="60" rx="14" fill="#F2CB67" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 732 790 V 824 M 752 786 V 826 M 772 790 V 822 M 792 786 V 826 M 812 790 V 824" fill="none" stroke="#C89837" stroke-width="4.5" opacity="0.8"/>
      <path d="M 842 720 C 862 716 880 722 890 736" fill="none" stroke="#F2CB67" stroke-width="12" opacity="0.8"/>
    </g>

    <!-- ======== 17. 狗屋（路右侧，花丛上方） ======== -->
    <g>
      <ellipse cx="1148" cy="834" rx="62" ry="9" fill="#7DB45D" opacity="0.5"/>
      <path d="M 1088 750 L 1148 700 L 1208 750 Z" fill="#E85A44" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 1102 742 L 1148 704 L 1194 742" fill="none" stroke="#F9B3A2" stroke-width="6" opacity="0.85"/>
      <rect x="1100" y="746" width="96" height="82" rx="5" fill="#F6E3BC" stroke="#3E2C21" stroke-width="8"/>
      <path d="M 1112 760 V 820 M 1184 760 V 820" fill="none" stroke="#D9B87E" stroke-width="5" opacity="0.7"/>
      <path d="M 1126 828 V 790 C 1126 772 1140 762 1148 762 C 1156 762 1170 772 1170 790 V 828 Z" fill="#6B4428" stroke="#3E2C21" stroke-width="7"/>
      <circle cx="1160" cy="800" r="3" fill="#F7C948"/>
      <!-- 狗屋小木牌 -->
      <g transform="translate(1148 730)">
        <rect x="-25" y="-16" width="50" height="26" rx="8" fill="#FFF3D8" stroke="#3E2C21" stroke-width="5"/>
        <text x="0" y="3" text-anchor="middle" font-size="17" font-weight="800" fill="#5B3B26" font-family="'Microsoft YaHei','PingFang SC',sans-serif">汪</text>
      </g>
      <!-- 饭碗 -->
      <g transform="translate(1210 846)">
        <path d="M -15 0 H 15 L 11 14 H -11 Z" fill="#F7C948" stroke="#3E2C21" stroke-width="5"/>
        <ellipse cx="0" cy="0" rx="15" ry="5" fill="#F2CB67" stroke="#3E2C21" stroke-width="4.5"/>
        <circle cx="-4" cy="-1" r="2.2" fill="#B67A4A"/>
        <circle cx="4" cy="0" r="2.2" fill="#B67A4A"/>
      </g>
    </g>

    <!-- ======== 18. 牧场小木牌 ======== -->
    <g transform="translate(90 704)">
      <rect x="-6" y="18" width="12" height="92" rx="5" fill="#B07A48" stroke="#3E2C21" stroke-width="5.5"/>
      <rect x="-64" y="-21" width="128" height="40" rx="12" fill="#FFF3D8" stroke="#3E2C21" stroke-width="6"/>
      <circle cx="-50" cy="-11" r="2.8" fill="#3E2C21"/>
      <circle cx="50" cy="-11" r="2.8" fill="#3E2C21"/>
      <text x="0" y="9" text-anchor="middle" font-size="22" font-weight="800" fill="#5B3B26" font-family="'Microsoft YaHei','PingFang SC',sans-serif" letter-spacing="1">开心牧场</text>
    </g>

    <!-- ======== 19. 向日葵、雏菊、草簇、石头 ======== -->
    <g>
      <use href="#farm-art-sunflower" transform="translate(22 904) scale(1.12)"/>
      <use href="#farm-art-sunflower" transform="translate(58 944) scale(1.32)"/>
    </g>
    <g>
      <use href="#farm-art-daisy" transform="translate(300 880) scale(1.1)"/>
      <use href="#farm-art-daisy" transform="translate(420 910) scale(1.0)"/>
      <use href="#farm-art-daisy" transform="translate(786 1010) scale(1.05)"/>
      <use href="#farm-art-daisy" transform="translate(1298 904) scale(1.0)"/>
      <use href="#farm-art-daisy" transform="translate(1234 1058) scale(1.2)"/>
      <use href="#farm-art-daisy" transform="translate(1386 884) scale(1.1)"/>
      <use href="#farm-art-daisy" transform="translate(1784 1086) scale(1.05)"/>
      <use href="#farm-art-daisy" transform="translate(682 846) scale(0.95)"/>
      <use href="#farm-art-daisy" transform="translate(1462 858) scale(1.05)"/>
    </g>
    <g fill="#7FB466" stroke="#3E2C21" stroke-width="3.6">
      <circle cx="230" cy="880" r="7"/>
      <circle cx="244" cy="872" r="7"/>
      <circle cx="248" cy="888" r="7"/>
      <circle cx="744" cy="990" r="7"/>
      <circle cx="758" cy="982" r="7"/>
      <circle cx="762" cy="998" r="7"/>
      <circle cx="1074" cy="884" r="6"/>
      <circle cx="1086" cy="878" r="6"/>
      <circle cx="1088" cy="892" r="6"/>
      <circle cx="1522" cy="856" r="6"/>
      <circle cx="1534" cy="850" r="6"/>
      <circle cx="1536" cy="864" r="6"/>
    </g>
    <g>
      <use href="#farm-art-tuft" transform="translate(34 772) scale(1.35)"/>
      <use href="#farm-art-tuft" transform="translate(150 862) scale(1.2)"/>
      <use href="#farm-art-tuft" transform="translate(408 930) scale(1.3)"/>
      <use href="#farm-art-tuft" transform="translate(740 900) scale(1.1)"/>
      <use href="#farm-art-tuft" transform="translate(792 1090) scale(1.35)"/>
      <use href="#farm-art-tuft" transform="translate(990 1070) scale(1.15)"/>
      <use href="#farm-art-tuft" transform="translate(1204 1086) scale(1.25)"/>
      <use href="#farm-art-tuft" transform="translate(1376 1062) scale(1.1)"/>
      <use href="#farm-art-tuft" transform="translate(1580 1090) scale(1.2)"/>
      <use href="#farm-art-tuft" transform="translate(1786 880) scale(1.2)"/>
      <use href="#farm-art-tuft" transform="translate(112 696) scale(0.95)"/>
      <use href="#farm-art-tuft" transform="translate(350 706) scale(0.9)"/>
      <use href="#farm-art-tuft" transform="translate(600 716) scale(0.85)"/>
      <use href="#farm-art-tuft" transform="translate(1284 690) scale(0.85)"/>
      <use href="#farm-art-tuft" transform="translate(1420 892) scale(1.0)"/>
      <use href="#farm-art-tuft" transform="translate(1648 870) scale(1.0)"/>
      <use href="#farm-art-tuft" transform="translate(1016 762) scale(0.9)"/>
      <use href="#farm-art-tuft" transform="translate(764 646) scale(0.85)"/>
    </g>
    <g>
      <ellipse cx="398" cy="1054" rx="17" ry="10" fill="#D9C7A6" stroke="#3E2C21" stroke-width="5.5"/>
      <path d="M 390 1050 Q 396 1044 404 1045" fill="none" stroke="#F3E7D0" stroke-width="4"/>
      <ellipse cx="800" cy="800" rx="12" ry="8" fill="#D9C7A6" stroke="#3E2C21" stroke-width="5"/>
      <ellipse cx="1012" cy="1034" rx="13" ry="8" fill="#C9B693" stroke="#3E2C21" stroke-width="4.5"/>
      <ellipse cx="1392" cy="1078" rx="12" ry="7" fill="#D9C7A6" stroke="#3E2C21" stroke-width="5"/>
      <ellipse cx="1762" cy="890" rx="11" ry="6.5" fill="#C9B693" stroke="#3E2C21" stroke-width="4.5"/>
    </g>

    <!-- ======== 20. 两只蝴蝶 ======== -->
    <g class="butterfly butterfly--1">
      <g transform="translate(1128 866) rotate(-12) scale(1.5)">
        <ellipse cx="-7" cy="-4" rx="7" ry="9" transform="rotate(-24 -7 -4)" fill="#F6B4C4" stroke="#3E2C21" stroke-width="2.8"/>
        <ellipse cx="7" cy="-4" rx="7" ry="9" transform="rotate(24 7 -4)" fill="#F6B4C4" stroke="#3E2C21" stroke-width="2.8"/>
        <ellipse cx="-5" cy="6" rx="4.6" ry="5.6" transform="rotate(-18 -5 6)" fill="#FBD5DE" stroke="#3E2C21" stroke-width="2.6"/>
        <ellipse cx="5" cy="6" rx="4.6" ry="5.6" transform="rotate(18 5 6)" fill="#FBD5DE" stroke="#3E2C21" stroke-width="2.6"/>
        <path d="M 0 -7 V 8" fill="none" stroke="#3E2C21" stroke-width="3"/>
        <path d="M 0 -7 Q -4 -13 -7 -12 M 0 -7 Q 4 -13 7 -12" fill="none" stroke="#3E2C21" stroke-width="2.4"/>
      </g>
    </g>
    <g class="butterfly butterfly--2">
      <g transform="translate(340 786) rotate(12) scale(1.35)">
        <ellipse cx="-7" cy="-4" rx="7" ry="9" transform="rotate(-24 -7 -4)" fill="#F7C948" stroke="#3E2C21" stroke-width="2.8"/>
        <ellipse cx="7" cy="-4" rx="7" ry="9" transform="rotate(24 7 -4)" fill="#F7C948" stroke="#3E2C21" stroke-width="2.8"/>
        <ellipse cx="-5" cy="6" rx="4.6" ry="5.6" transform="rotate(-18 -5 6)" fill="#FFE9A8" stroke="#3E2C21" stroke-width="2.6"/>
        <ellipse cx="5" cy="6" rx="4.6" ry="5.6" transform="rotate(18 5 6)" fill="#FFE9A8" stroke="#3E2C21" stroke-width="2.6"/>
        <path d="M 0 -7 V 8" fill="none" stroke="#3E2C21" stroke-width="3"/>
        <path d="M 0 -7 Q -4 -13 -7 -12 M 0 -7 Q 4 -13 7 -12" fill="none" stroke="#3E2C21" stroke-width="2.4"/>
      </g>
    </g>

  </g>
</svg>`;
})();
