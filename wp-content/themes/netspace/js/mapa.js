(function () {
    var pokrytie = document.getElementById('pokrytie');
    var okno = pokrytie ? pokrytie.querySelector('.mapa-okno') : null;
    if (!okno) { return; }

    var mapa = okno.querySelector('.mapa');
    var oblasti = mapa.querySelectorAll('.mapa-oblast');
    var stitky = mapa.querySelectorAll('.mapa-stitok');
    var mena = mapa.querySelectorAll('.mapa-mena');
    var prepinac = pokrytie.querySelectorAll('.pokrytie-prepinac button');
    var zoznam = document.getElementById('obce-zoznam');
    var obce = pokrytie.querySelectorAll('[data-obec]');
    var mobil = window.matchMedia('(max-width: 600px)');
    var tablet = window.matchMedia('(max-width: 991px)');
    var pokojne = window.matchMedia('(prefers-reduced-motion: reduce)');
    var SIRKA = 1101;
    var VYSKA = 631;
    var TRVANIE = 750;
    var vybrana = '';
    var aktualny = null;
    var animacia = null;
    var sirkaOkna = okno.clientWidth;

    var kazdy = function (zoznamPrvkov, fn) {
        Array.prototype.forEach.call(zoznamPrvkov, fn);
    };

    var pomerCelej = function () {
        return SIRKA / (tablet.matches ? 580 : VYSKA);
    };

    var pohlad = function (kluc) {
        if (!kluc) {
            return { x: SIRKA / 2, y: VYSKA / 2, w: SIRKA, pomer: pomerCelej() };
        }
        var oblast = mapa.querySelector('.mapa-oblast[data-oblast="' + kluc + '"]');
        var v = oblast.getAttribute(tablet.matches ? 'data-vyrez-mobil' : 'data-vyrez').split(' ').map(Number);
        var pomer = mobil.matches ? 0.85 : tablet.matches ? 1.3 : SIRKA / VYSKA;
        return { x: v[0] + v[2] / 2, y: v[1] + v[3] / 2, w: Math.max(v[2], v[3] * pomer), pomer: pomer };
    };

    var nastav = function (p) {
        var h = p.w / p.pomer;
        mapa.setAttribute('viewBox', [p.x - p.w / 2, p.y - h / 2, p.w, h].map(function (c) { return c.toFixed(3); }).join(' '));
        aktualny = p;
    };

    var hotovo = function (ciel) {
        nastav(ciel);
        okno.style.aspectRatio = vybrana ? String(ciel.pomer) : '';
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
            oblast.classList.toggle('je-nad', !vybrana && oblast.getAttribute('data-oblast') === kluc);
        });
    };

    var vyber = function (kluc, hned) {
        if (kluc === vybrana && !hned) { return; }
        vybrana = kluc;
        sirkaOkna = okno.clientWidth;
        zvyrazniOblast('');
        okno.classList.toggle('je-priblizena', kluc !== '');
        kazdy(mena, function (skupina) {
            skupina.classList.toggle('je-vybrana', skupina.getAttribute('data-oblast') === kluc);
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

    var platno = document.createElement('canvas').getContext('2d');

    var pozadiaMien = function () {
        kazdy(mapa.querySelectorAll('.mapa-meno:not(.mapa-meno-sused)'), function (text) {
            var styl = window.getComputedStyle(text);
            var velkost = parseFloat(text.getAttribute('font-size'));
            platno.font = styl.fontWeight + ' 100px ' + styl.fontFamily;
            var riadky = text.querySelectorAll('tspan');
            var sirka = 0;
            kazdy(riadky.length ? riadky : [text], function (riadok) {
                sirka = Math.max(sirka, platno.measureText(riadok.textContent).width * velkost / 100);
            });
            var navyse = Math.max(riadky.length - 1, 0) * velkost * 1.1;
            var pozadie = text.previousElementSibling;
            if (!pozadie || pozadie.nodeName.toLowerCase() !== 'rect') {
                pozadie = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                text.parentNode.insertBefore(pozadie, text);
            }
            pozadie.setAttribute('x', parseFloat(text.getAttribute('x')) - sirka / 2 - velkost * 0.6);
            pozadie.setAttribute('y', parseFloat(text.getAttribute('y')) - velkost * 1.1 - navyse / 2);
            pozadie.setAttribute('width', sirka + velkost * 1.2);
            pozadie.setAttribute('height', velkost * 1.5 + navyse);
            pozadie.setAttribute('rx', velkost * 0.75);
        });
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

    kazdy(obce, function (prvok) {
        var nazov = prvok.getAttribute('data-obec');
        var zvyrazni = function (zapnut) {
            kazdy(obce, function (iny) {
                if (iny.getAttribute('data-obec') === nazov) { iny.classList.toggle('je-zvyraznena', zapnut); }
            });
        };
        prvok.addEventListener('mouseenter', function () { zvyrazni(vybrana !== ''); });
        prvok.addEventListener('mouseleave', function () { zvyrazni(false); });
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
    pozadiaMien();
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(pozadiaMien);
        document.fonts.addEventListener('loadingdone', pozadiaMien);
    }

    var hladana = /[?&]oblast=([a-z-]+)/.exec(window.location.search);
    if (hladana && mapa.querySelector('.mapa-oblast[data-oblast="' + hladana[1] + '"]')) {
        vyber(hladana[1], true);
    }
}());
