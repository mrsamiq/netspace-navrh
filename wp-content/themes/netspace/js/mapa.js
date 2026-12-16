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
    var OKRAJ = 0.035;
    var MEDZERA = 4;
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
        return a.x < b.x + b.w + MEDZERA && b.x < a.x + a.w + MEDZERA && a.y < b.y + b.h + MEDZERA && b.y < a.y + a.h + MEDZERA;
    };

    var POSUNY = [];
    for (var px = -70; px <= 70; px += 2) {
        for (var py = -44; py <= 44; py += 2) {
            POSUNY.push([px, py, px * px + 1.6 * py * py]);
        }
    }
    POSUNY.sort(function (a, b) { return a[2] - b[2]; });

    var najdiMiesto = function (n, obsadene, sirka, vyska) {
        var najlepsie = null;
        n.tvary.forEach(function (v) {
            for (var i = 0; i < POSUNY.length; i++) {
                var cena = POSUNY[i][2] + v.navyse;
                if (najlepsie && cena >= najlepsie.cena) { return; }
                var r = { x: n.x + POSUNY[i][0] - v.w / 2, y: n.y + POSUNY[i][1] - v.h / 2, w: v.w, h: v.h, riadky: v.riadky, cena: cena };
                if (r.x >= OKRAJ * sirka && r.y >= OKRAJ * vyska && r.x + r.w <= (1 - OKRAJ) * sirka && r.y + r.h <= (1 - OKRAJ) * vyska
                    && !obsadene.some(function (o) { return o && pretina(r, o); })) {
                    najlepsie = r;
                    return;
                }
            }
        });
        return najlepsie;
    };

    var velkostPisma = function () {
        return okno.clientWidth < 360 ? 10 : mobil.matches ? 11 : tablet.matches ? 13 : okno.clientWidth < 1100 ? 14 : 15;
    };

    var tvaryNazvu = function (nazov, velkost) {
        var sirka = function (text) { return sirkaTextu(text, 900, velkost) + velkost; };
        var tvary = [{ riadky: [nazov], w: sirka(nazov), h: velkost * 1.45, navyse: 0 }];
        var slova = nazov.split(' ');
        for (var i = 1; i < slova.length && mobil.matches; i++) {
            var riadky = [slova.slice(0, i).join(' '), slova.slice(i).join(' ')];
            tvary.push({ riadky: riadky, w: Math.max(sirka(riadky[0]), sirka(riadky[1])), h: velkost * 2.5, navyse: 40 });
        }
        return tvary;
    };

    var popisyOblasti = function (kluc) {
        var velkost = velkostPisma();
        return Array.prototype.map.call(oblastPodla(kluc).querySelectorAll('.mapa-obec'), function (obec) {
            var tvary = tvaryNazvu(obec.getAttribute('data-obec'), velkost);
            return { stred: cisla(obec, 'data-stred'), tvary: tvary, w: Math.min.apply(null, tvary.map(function (v) { return v.w; })), h: tvary[tvary.length - 1].h };
        });
    };

    var pohlad = function (kluc) {
        if (!kluc) {
            return { x: SIRKA / 2, y: VYSKA / 2, w: SIRKA, pomer: SIRKA / (tablet.matches ? 580 : VYSKA) };
        }
        var b = cisla(oblastPodla(kluc), 'data-box');
        var pomer = mobil.matches ? 0.85 : tablet.matches ? 1.3 : SIRKA / VYSKA;
        var sirka = okno.clientWidth, popisy = popisyOblasti(kluc);
        var w = Math.max(b[2] - b[0], (b[3] - b[1]) * pomer) * 1.14;
        for (var i = 0; i < 4; i++) {
            var s = sirka / w, okraj = OKRAJ * w * 1.3;
            var x0 = b[0] - w * 0.06, x1 = b[2] + w * 0.06, y0 = b[1] - w / pomer * 0.07, y1 = b[3] + w / pomer * 0.07;
            popisy.forEach(function (n) {
                x0 = Math.min(x0, n.stred[0] - n.w / 2 / s - okraj);
                x1 = Math.max(x1, n.stred[0] + n.w / 2 / s + okraj);
                y1 = Math.max(y1, n.stred[1] + n.h / 2 / s + okraj);
            });
            w = Math.max(x1 - x0, (y1 - y0) * pomer);
        }
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: w, pomer: pomer };
    };

    var nakresli = function (meno, atributy) {
        var e = document.createElementNS(SVG, meno);
        Object.keys(atributy).forEach(function (k) { e.setAttribute(k, atributy[k]); });
        nazvy.appendChild(e);
        return e;
    };

    var rozmiestni = function (popisy, prekazky, sirka, vyska) {
        var najlepsie = null;
        for (var pokus = 0; pokus < 24; pokus++) {
            var miesta = popisy.map(function () { return null; });
            var poradie = popisy.map(function (n, i) { return [i, pokus ? Math.sin((i + 1) * (pokus + 1) * 12.9898) : -n.w]; })
                .sort(function (a, b) { return a[1] - b[1]; });
            for (var kolo = 0; kolo < 3; kolo++) {
                poradie.forEach(function (p) {
                    miesta[p[0]] = null;
                    miesta[p[0]] = najdiMiesto(popisy[p[0]], miesta.concat(prekazky), sirka, vyska);
                });
            }
            var cena = miesta.reduce(function (spolu, m) { return spolu + (m ? m.cena : 100000); }, 0);
            if (!najlepsie || cena < najlepsie.cena) { najlepsie = { cena: cena, miesta: miesta }; }
            if (!cena) { break; }
        }
        return najlepsie.miesta;
    };

    var kresliNazvy = function () {
        nazvy.textContent = '';
        if (!vybrana) { return; }
        var v = aktualny, sirka = okno.clientWidth, vyska = okno.clientHeight, s = sirka / v.w;
        var x0 = v.x - v.w / 2, y0 = v.y - v.w / v.pomer / 2;
        var velkost = velkostPisma(), prekazky = [];
        var popisy = popisyOblasti(vybrana);
        popisy.forEach(function (n) {
            n.x = (n.stred[0] - x0) * s;
            n.y = (n.stred[1] - y0) * s;
        });
        if (vybrana === 'detva') {
            var bod = mobil.matches ? 4 : 6;
            prekazky.push({ x: (CENTRALA[0] - x0) * s - bod - 2, y: (CENTRALA[1] - y0) * s - bod - 2, w: bod * 2 + 4, h: bod * 2 + 4 });
            nakresli('circle', { cx: CENTRALA[0], cy: CENTRALA[1], r: bod / s });
        }
        rozmiestni(popisy, prekazky, sirka, vyska).forEach(function (r) {
            if (!r) { return; }
            nakresli('rect', { x: (r.x / s + x0).toFixed(3), y: (r.y / s + y0).toFixed(3), width: (r.w / s).toFixed(3), height: (r.h / s).toFixed(3), rx: (velkost * 0.72 / s).toFixed(3) });
            r.riadky.forEach(function (riadok, i) {
                var y = r.y + r.h / 2 + (i - (r.riadky.length - 1) / 2) * velkost * 1.08 + velkost * 0.35;
                nakresli('text', { x: ((r.x + r.w / 2) / s + x0).toFixed(3), y: (y / s + y0).toFixed(3), 'font-size': (velkost / s).toFixed(3) }).textContent = riadok;
            });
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
