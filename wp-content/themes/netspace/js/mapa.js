(function () {
    var pokrytie = document.getElementById('pokrytie');
    var mapa = pokrytie ? pokrytie.querySelector('.mapa') : null;
    if (mapa) {
        var spat = pokrytie.querySelector('.mapa-spat');
        var prepinac = pokrytie.querySelectorAll('.pokrytie-prepinac button');
        var oblasti = pokrytie.querySelectorAll('.mapa-oblast');
        var zoznamy = pokrytie.querySelectorAll('.pokrytie-obce');
        var obce = pokrytie.querySelectorAll('[data-obec]');
        var celaMapa = mapa.getAttribute('viewBox').split(' ').map(Number);
        var aktualna = celaMapa.slice();
        var animacia = null;
        var vybrana = null;
        var mobil = window.matchMedia('(max-width: 600px)');

        var vyrezOblasti = function (oblast) {
            return oblast.getAttribute(mobil.matches ? 'data-vyrez-mobil' : 'data-vyrez').split(' ').map(Number);
        };

        var posun = function (ciel) {
            var zaciatok = aktualna.slice();
            var cas = null;
            var pokojne = mobil.matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            cancelAnimationFrame(animacia);
            var krok = function (teraz) {
                if (cas === null) { cas = teraz; }
                var t = pokojne ? 1 : Math.min((teraz - cas) / 700, 1);
                var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
                aktualna = zaciatok.map(function (hodnota, i) { return hodnota + (ciel[i] - hodnota) * e; });
                mapa.setAttribute('viewBox', aktualna.join(' '));
                if (t < 1) { animacia = requestAnimationFrame(krok); }
            };
            animacia = requestAnimationFrame(krok);
        };

        var priblizit = function (oblast) {
            if (mapa.classList.contains('je-priblizena')) { return; }
            var kluc = oblast.getAttribute('data-oblast');
            mapa.classList.add('je-priblizena');
            stitkyObci();
            Array.prototype.forEach.call(oblasti, function (ina) {
                ina.classList.toggle('je-vybrana', ina.getAttribute('data-oblast') === kluc);
            });
            vybrana = oblast;
            posun(vyrezOblasti(oblast));
            spat.hidden = false;
            Array.prototype.forEach.call(zoznamy, function (zoznam) {
                zoznam.hidden = zoznam.getAttribute('data-oblast') !== kluc;
            });
            Array.prototype.forEach.call(prepinac, function (tlacidlo) {
                tlacidlo.setAttribute('aria-pressed', tlacidlo.getAttribute('data-oblast') === kluc ? 'true' : 'false');
            });
        };

        var oblastPodla = function (kluc) {
            return mapa.querySelector('.mapa-oblast[data-oblast="' + kluc + '"]');
        };

        var prepnut = function (oblast) {
            mapa.classList.remove('je-priblizena');
            priblizit(oblast);
        };

        var oddialit = function () {
            mapa.classList.remove('je-priblizena');
            vybrana = null;
            Array.prototype.forEach.call(oblasti, function (oblast) { oblast.classList.remove('je-vybrana'); });
            posun(celaMapa);
            spat.hidden = true;
            Array.prototype.forEach.call(zoznamy, function (zoznam) { zoznam.hidden = true; });
            Array.prototype.forEach.call(prepinac, function (tlacidlo) { tlacidlo.setAttribute('aria-pressed', 'false'); });
        };

        var zmenaSirky = function () {
            if (mobil.matches) {
                prepnut(vybrana || oblasti[0]);
            } else if (vybrana) {
                prepnut(vybrana);
            }
        };

        if (mobil.addEventListener) {
            mobil.addEventListener('change', zmenaSirky);
        } else {
            mobil.addListener(zmenaSirky);
        }

        Array.prototype.forEach.call(prepinac, function (tlacidlo) {
            tlacidlo.addEventListener('click', function () { prepnut(oblastPodla(tlacidlo.getAttribute('data-oblast'))); });
        });

        Array.prototype.forEach.call(oblasti, function (oblast) {
            oblast.addEventListener('click', function () { priblizit(oblast); });
            oblast.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    priblizit(oblast);
                }
            });
        });

        spat.addEventListener('click', oddialit);
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !mobil.matches && mapa.classList.contains('je-priblizena')) { oddialit(); }
        });

        var platno = document.createElement('canvas').getContext('2d');

        var stitkyObci = function () {
            Array.prototype.forEach.call(mapa.querySelectorAll('.mapa-meno:not(.mapa-meno-sused)'), function (text) {
                var styl = window.getComputedStyle(text);
                var velkost = parseFloat(text.getAttribute('font-size'));
                platno.font = styl.fontWeight + ' 100px ' + styl.fontFamily;
                var riadky = text.querySelectorAll('tspan');
                var obsah = riadky.length ? Array.prototype.map.call(riadky, function (riadok) { return riadok.textContent; }) : [text.textContent];
                var sirka = Math.max.apply(null, obsah.map(function (riadok) { return platno.measureText(riadok).width; })) * velkost / 100;
                var box = { x: parseFloat(text.getAttribute('x')) - sirka / 2, width: sirka };
                var stred = parseFloat(text.getAttribute('y')) - velkost * 0.35;
                var navyse = (obsah.length - 1) * velkost * 1.1;
                var stitok = text.previousElementSibling;
                if (!stitok || stitok.getAttribute('class') !== 'mapa-meno-pozadie') {
                    stitok = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                    stitok.setAttribute('class', 'mapa-meno-pozadie');
                    text.parentNode.insertBefore(stitok, text);
                }
                stitok.setAttribute('x', box.x - velkost * 0.6);
                stitok.setAttribute('y', stred - velkost * 0.75 - navyse / 2);
                stitok.setAttribute('width', box.width + velkost * 1.2);
                stitok.setAttribute('height', velkost * 1.5 + navyse);
                stitok.setAttribute('rx', velkost * 0.75);
            });
        };

        stitkyObci();
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(stitkyObci);
            document.fonts.addEventListener('loadingdone', stitkyObci);
        }

        var zvyrazniObec = function (nazov, zapnut) {
            Array.prototype.forEach.call(obce, function (prvok) {
                if (prvok.getAttribute('data-obec') === nazov) {
                    prvok.classList.toggle('je-zvyraznena', zapnut);
                }
            });
        };

        Array.prototype.forEach.call(obce, function (prvok) {
            var nazov = prvok.getAttribute('data-obec');
            prvok.addEventListener('mouseenter', function () { zvyrazniObec(nazov, true); });
            prvok.addEventListener('mouseleave', function () { zvyrazniObec(nazov, false); });
            prvok.addEventListener('focus', function () { zvyrazniObec(nazov, true); });
            prvok.addEventListener('blur', function () { zvyrazniObec(nazov, false); });
        });

        var hladana = /[?&]oblast=([a-z-]+)/.exec(window.location.search);
        var zvolena = hladana ? oblastPodla(hladana[1]) : null;
        if (zvolena) {
            priblizit(zvolena);
        } else if (mobil.matches) {
            zmenaSirky();
        }
    }
}());
