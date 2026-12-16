(function () {
    var pokrytie = document.getElementById('pokrytie');
    var okno = pokrytie ? pokrytie.querySelector('.mapa-okno') : null;
    if (!okno) { return; }

    var SVG = 'http://www.w3.org/2000/svg';
    var mapa = okno.querySelector('.mapa');
    var oblasti = mapa.querySelectorAll('.mapa-oblast');
    var stitky = mapa.querySelectorAll('.mapa-stitok');
    var nazvy = mapa.querySelector('.mapa-nazvy');
    var prepinac = pokrytie.querySelectorAll('.pokrytie-prepinac button');
    var zoznam = document.getElementById('obce-zoznam');
    var obce = pokrytie.querySelectorAll('[data-obec]');
    var mobil = window.matchMedia('(max-width: 600px)');
    var tablet = window.matchMedia('(max-width: 991px)');
    var pokojne = window.matchMedia('(prefers-reduced-motion: reduce)');
    var SIRKA = 1101;
    var VYSKA = 631;
    var TRVANIE = 750;
    var CENTRALA = [497.3, 374.2];
    var vybrana = '';
    var aktualny = null;
    var animacia = null;
    var sirkaOkna = okno.clientWidth;

    var kazdy = function (prvky, fn) {
        Array.prototype.forEach.call(prvky, fn);
    };

    var cisla = function (prvok, atribut) {
        return prvok.getAttribute(atribut).split(' ').map(Number);
    };

    var oblastPodla = function (kluc) {
        return mapa.querySelector('.mapa-oblast[data-oblast="' + kluc + '"]');
    };

    var pohlad = function (kluc) {
        if (!kluc) {
            return { x: SIRKA / 2, y: VYSKA / 2, w: SIRKA, pomer: SIRKA / (tablet.matches ? 580 : VYSKA) };
        }
        var b = cisla(oblastPodla(kluc), 'data-box');
        var pomer = mobil.matches ? 0.85 : tablet.matches ? 1.3 : SIRKA / VYSKA;
        var okraj = mobil.matches ? 1.2 : 1.26;
        return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, w: Math.max(b[2] - b[0], (b[3] - b[1]) * pomer) * okraj, pomer: pomer };
    };

    var nastav = function (p) {
        var h = p.w / p.pomer;
        mapa.setAttribute('viewBox', [p.x - p.w / 2, p.y - h / 2, p.w, h].map(function (c) { return c.toFixed(3); }).join(' '));
        okno.style.setProperty('--cele', Math.max(0, Math.min(1, (p.w - 380) / 500)).toFixed(3));
        aktualny = p;
    };

    var platno = document.createElement('canvas').getContext('2d');

    var sirkaTextu = function (text, hrubka, velkost) {
        platno.font = hrubka + ' 100px Flexo, system-ui, sans-serif';
        return platno.measureText(text).width * velkost / 100;
    };

    var pretina = function (a, b) {
        return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    };

    var najdiMiesto = function (n, obsadene, sirka, vyska) {
        var najlepsie = null;
        n.moznosti.forEach(function (m) {
            if (najlepsie && m[2] >= najlepsie.cena) { return; }
            var r = { x: m[0] - n.w / 2, y: m[1] - n.h / 2, w: n.w, h: n.h };
            if (r.x < n.okraj * sirka || r.y < n.okraj * vyska || r.x + r.w > (1 - n.okraj) * sirka || r.y + r.h > (1 - n.okraj) * vyska) { return; }
            if (obsadene.some(function (o) { return pretina(r, o); })) { return; }
            if (n.mimo && n.mimo(r)) { return; }
            najlepsie = { x: m[0], y: m[1], cena: m[2], r: r };
        });
        return najlepsie;
    };

    var moznosti = function (body, w, h, volne) {
        var vysledok = [];
        body.forEach(function (b, i) {
            [0, -0.5, 0.5, -1, 1, -1.5, 1.5].slice(0, volne ? 7 : 3).forEach(function (dy) {
                [0, -0.2, 0.2, -0.45, 0.45].slice(0, volne ? 5 : 3).forEach(function (dx) {
                    vysledok.push([b[0] + dx * w, b[1] + dy * h, i * 5 + Math.abs(dy) * h * 1.3 + Math.abs(dx) * w * 0.5]);
                });
            });
        });
        return vysledok;
    };

    var nakresli = function (meno, atributy, trieda) {
        var e = document.createElementNS(SVG, meno);
        Object.keys(atributy).forEach(function (k) { e.setAttribute(k, atributy[k]); });
        if (trieda) { e.setAttribute('class', trieda); }
        nazvy.appendChild(e);
        return e;
    };

    var rozmiestni = function (hlavne, obsadene, sirka, vyska) {
        var poradie = hlavne.slice().sort(function (a, b) { return a.plocha - b.plocha; });
        var najlepsie = null;
        for (var pokus = 0; pokus < 40; pokus++) {
            var zatial = obsadene.slice(), miesta = [], chybaju = [], cena = 0;
            poradie.forEach(function (n) {
                var m = najdiMiesto(n, zatial, sirka, vyska);
                if (m) {
                    zatial.push(m.r);
                    miesta.push([n, m]);
                    cena += m.cena;
                } else {
                    chybaju.push(n);
                    cena += 1000;
                }
            });
            if (!najlepsie || cena < najlepsie.cena) { najlepsie = { cena: cena, miesta: miesta, obsadene: zatial }; }
            if (!chybaju.length) { break; }
            poradie = chybaju.concat(poradie.filter(function (n) { return chybaju.indexOf(n) < 0; }));
        }
        return najlepsie;
    };

    var kresliNazvy = function () {
        nazvy.textContent = '';
        if (!vybrana) { return; }
        var v = aktualny, sirka = okno.clientWidth, vyska = okno.clientHeight, s = sirka / v.w;
        var x0 = v.x - v.w / 2, y0 = v.y - v.w / v.pomer / 2;
        var velkost = mobil.matches ? 12 : tablet.matches ? 14 : 16;
        var mensia = mobil.matches ? 11 : tablet.matches ? 12 : 14;
        var naObraz = function (x, y) { return [(x - x0) * s, (y - y0) * s]; };
        var vybraneObce = mapa.querySelectorAll('.mapa-oblast.je-vybrana .mapa-obec path');
        var bodMapy = mapa.createSVGPoint();
        var naVybranej = function (r) {
            for (var i = 0; i <= 6; i++) {
                for (var j = 0; j < 2; j++) {
                    bodMapy.x = (r.x + r.w * i / 6) / s + x0;
                    bodMapy.y = (r.y + r.h * (j ? 0.85 : 0.15)) / s + y0;
                    for (var k = 0; k < vybraneObce.length; k++) {
                        if (vybraneObce[k].isPointInFill(bodMapy)) { return true; }
                    }
                }
            }
            return false;
        };
        var hlavne = [], vedlajsie = [], obsadene = [];
        var text = function (n, x, y, trieda) {
            nakresli('text', { x: (x / s + x0).toFixed(3), y: ((y + n.velkost * 0.35) / s + y0).toFixed(3), 'font-size': (n.velkost / s).toFixed(3) }, trieda).textContent = n.nazov;
        };
        kazdy(mapa.querySelectorAll('.mapa-obec'), function (obec) {
            var nasa = obec.parentNode.parentNode.getAttribute('data-oblast') === vybrana;
            var nazov = obec.getAttribute('data-obec');
            var velke = nasa ? velkost : mensia;
            var w = sirkaTextu(nazov, nasa ? 900 : 700, velke) + (nasa ? velke * 1.1 : 6);
            var h = velke * (nasa ? 1.55 : 1.25);
            var c = cisla(obec, 'data-body'), body = [], box = obec.getBBox();
            for (var i = 0; i < c.length; i += 2) { body.push(naObraz(c[i], c[i + 1])); }
            (nasa ? hlavne : vedlajsie).push({ nazov: nazov, w: w, h: h, okraj: nasa ? 0.035 : 0.045, mimo: nasa ? null : naVybranej, velkost: velke, plocha: box.width * box.height, moznosti: moznosti(body, w, h, nasa) });
        });
        if (vybrana === 'detva') {
            var c = naObraz(CENTRALA[0], CENTRALA[1]);
            obsadene.push({ x: c[0] - 8, y: c[1] - 8, w: 16, h: 16 });
            nakresli('circle', { cx: CENTRALA[0], cy: CENTRALA[1], r: (mobil.matches ? 4 : 6) / s });
        }
        var najlepsie = rozmiestni(hlavne, obsadene, sirka, vyska);
        obsadene = najlepsie.obsadene;
        vedlajsie.sort(function (a, b) { return b.plocha - a.plocha; }).forEach(function (n) {
            var m = najdiMiesto(n, obsadene, sirka, vyska);
            if (m) {
                obsadene.push(m.r);
                text(n, m.x, m.y, 'mapa-nazov-sused');
            }
        });
        kazdy(mapa.querySelectorAll('[data-mesto]'), function (mesto) {
            var nazov = mesto.getAttribute('data-mesto');
            var b = naObraz(parseFloat(mesto.getAttribute('cx')), parseFloat(mesto.getAttribute('cy')));
            var w = sirkaTextu(nazov, 400, mensia) + 10, h = mensia * 1.3 + 6;
            var n = { nazov: nazov, w: w, h: h, okraj: 0.04, mimo: naVybranej, velkost: mensia, moznosti: [[b[0], b[1] - h, 0], [b[0], b[1] + h, 1], [b[0] + w / 2 + 6, b[1], 2], [b[0] - w / 2 - 6, b[1], 3]] };
            var bod = { x: b[0] - 4, y: b[1] - 4, w: 8, h: 8 };
            var m = obsadene.some(function (o) { return pretina(bod, o); }) ? null : najdiMiesto(n, obsadene, sirka, vyska);
            if (m) {
                obsadene.push(m.r, bod);
                nakresli('circle', { cx: mesto.getAttribute('cx'), cy: mesto.getAttribute('cy'), r: 3 / s }, 'mapa-mesto-bod');
                text(n, m.x, m.y, 'mapa-nazov-mesto');
            }
        });
        najlepsie.miesta.forEach(function (d) {
            var r = d[1].r;
            nakresli('rect', { x: (r.x / s + x0).toFixed(3), y: (r.y / s + y0).toFixed(3), width: (r.w / s).toFixed(3), height: (r.h / s).toFixed(3), rx: (r.h / 2 / s).toFixed(3) });
            text(d[0], d[1].x, d[1].y);
        });
    };

    var hotovo = function (ciel) {
        nastav(ciel);
        okno.style.aspectRatio = vybrana ? String(ciel.pomer) : '';
        okno.classList.toggle('je-podrobna', vybrana !== '');
        kresliNazvy();
        okno.classList.add('je-hotova');
    };

    var posun = function (ciel, hned) {
        cancelAnimationFrame(animacia);
        okno.classList.remove('je-hotova');
        if (hned || pokojne.matches) {
            hotovo(ciel);
            return;
        }
        var z = aktualny;
        var cas = null;
        var meniVysku = Math.abs(z.pomer - ciel.pomer) > 0.01;
        var krok = function (teraz) {
            if (!cas) {
                cas = cas === null ? 0 : teraz;
                animacia = requestAnimationFrame(krok);
                return;
            }
            var t = Math.min((teraz - cas) / TRVANIE, 1);
            if (t === 1) {
                hotovo(ciel);
                return;
            }
            var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            var oblukom = z.w < SIRKA && ciel.w < SIRKA ? 1 + 0.5 * Math.sin(Math.PI * e) : 1;
            var w = z.w * Math.pow(ciel.w / z.w, e);
            var p = Math.abs(ciel.w - z.w) > 300 ? (z.w - w) / (z.w - ciel.w) : e;
            var pomer = z.pomer + (ciel.pomer - z.pomer) * e;
            if (meniVysku) { okno.style.aspectRatio = pomer.toFixed(4); }
            nastav({ x: z.x + (ciel.x - z.x) * p, y: z.y + (ciel.y - z.y) * p, w: w * oblukom, pomer: pomer });
            animacia = requestAnimationFrame(krok);
        };
        animacia = requestAnimationFrame(krok);
    };

    var zvyrazniOblast = function (kluc) {
        kazdy(oblasti, function (oblast) {
            var k = oblast.getAttribute('data-oblast');
            oblast.classList.toggle('je-nad', k === kluc && k !== vybrana);
        });
    };

    var vyber = function (kluc, hned) {
        if (kluc === vybrana && !hned) { return; }
        vybrana = kluc;
        sirkaOkna = okno.clientWidth;
        zvyrazniOblast('');
        okno.classList.toggle('je-priblizena', kluc !== '');
        if (kluc) { okno.classList.add('je-podrobna'); }
        kazdy(oblasti, function (oblast) {
            oblast.classList.toggle('je-vybrana', oblast.getAttribute('data-oblast') === kluc);
        });
        kazdy(prepinac, function (tlacidlo) {
            tlacidlo.setAttribute('aria-pressed', tlacidlo.getAttribute('data-oblast') === kluc ? 'true' : 'false');
        });
        zoznam.classList.toggle('obce-vyber', kluc !== '');
        kazdy(zoznam.children, function (polozka) {
            polozka.classList.toggle('je-v-oblasti', polozka.getAttribute('data-oblast') === kluc);
        });
        posun(pohlad(kluc), hned);
    };

    kazdy(prepinac, function (tlacidlo) {
        tlacidlo.addEventListener('click', function () { vyber(tlacidlo.getAttribute('data-oblast')); });
    });

    kazdy(stitky, function (stitok) {
        var kluc = stitok.getAttribute('data-oblast');
        stitok.addEventListener('click', function () { vyber(kluc); });
        stitok.addEventListener('mouseenter', function () { zvyrazniOblast(kluc); });
        stitok.addEventListener('mouseleave', function () { zvyrazniOblast(''); });
    });

    kazdy(oblasti, function (oblast) {
        var kluc = oblast.getAttribute('data-oblast');
        oblast.addEventListener('click', function (e) {
            if (kluc !== vybrana) {
                e.preventDefault();
                vyber(kluc);
            }
        });
        oblast.addEventListener('mouseenter', function () { zvyrazniOblast(kluc); });
        oblast.addEventListener('mouseleave', function () { zvyrazniOblast(''); });
    });

    kazdy(obce, function (obec) {
        var nazov = obec.getAttribute('data-obec');
        var zvyrazni = function (zapnut) {
            kazdy(obce, function (ina) {
                if (ina.getAttribute('data-obec') === nazov) { ina.classList.toggle('je-zvyraznena', zapnut); }
            });
        };
        obec.addEventListener('mouseenter', function () { zvyrazni(vybrana !== ''); });
        obec.addEventListener('mouseleave', function () { zvyrazni(false); });
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && vybrana) { vyber(''); }
    });

    window.addEventListener('resize', function () {
        if (okno.clientWidth !== sirkaOkna) {
            sirkaOkna = okno.clientWidth;
            posun(pohlad(vybrana), true);
        }
    });

    nastav(pohlad(''));
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(kresliNazvy);
        document.fonts.addEventListener('loadingdone', kresliNazvy);
    }

    var hladana = /[?&]oblast=([a-z-]+)/.exec(window.location.search);
    if (hladana && oblastPodla(hladana[1])) {
        vyber(hladana[1], true);
    }
}());
