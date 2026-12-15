(function () {
    var hlavicka = document.querySelector('header');
    if (!hlavicka) return;
    function posun() {
        hlavicka.classList.toggle('je-posunuta', window.scrollY > 10);
    }
    posun();
    window.addEventListener('scroll', posun, { passive: true });
})();
$(function () {
    $('#ns_burger_menu').on('click', 'a[href*="#"]', function () {
        if ($('#ns_burger_menu').hasClass('active')) {
            $('.ns-burger-icon').trigger('click');
        }
    });
});
$(function () {
    var tlacidlo = document.getElementById('obce-tlacidlo');
    if (!tlacidlo) {
        return;
    }
    tlacidlo.addEventListener('click', function () {
        var vsetky = document.getElementById('obce-zoznam').classList.toggle('obce-vsetky');
        tlacidlo.setAttribute('aria-expanded', vsetky);
        tlacidlo.textContent = vsetky ? 'Zobraziť menej' : 'Zobraziť všetky';
        if (!vsetky && tlacidlo.getBoundingClientRect().top < 120) {
            tlacidlo.scrollIntoView({ block: 'center' });
        }
    });
});


$(document).ready(function() {
	
	$('#netspace-slider').owlCarousel({
    loop:true,
    responsiveClass:true,
	items:1,
	navText : ["<i class='fa fa-chevron-left slider-left'></i>","<i class='fa fa-chevron-right slider-right'></i>"],
    nav:true,
	smartSpeed: 1500,
    pagination:false,
	autoplayTimeout: 7000,  
    autoplay:false
	
	});

	$("#servis-slider").owlCarousel({

	loop:true,
	responsiveClass:true,
    responsive:{
        0:{
            items:1
        },
        600:{
            items:1
        },
        1000:{
            items:2
        },
		1280:{
            items:2
        },
		1366:{
            items:3
        },
		2000:{
            items:4
        }
    },
	smartSpeed: 1500,
    pagination:false,
	autoplayTimeout: 7000,  
    autoplay:false
	
	});

   

    $("#blog-slider").owlCarousel({

    loop:true,
	responsiveClass:true,
    responsive:{
        0:{
            items:1,
            margin:12
        },
        901:{
            items:3,
            margin:24
        }
    },
	smartSpeed: 1500,
    pagination:false,
	autoplayTimeout: 7000,  
    autoplay:false
	
    });
	
	
	
	
});


var prevScrollpos = window.pageYOffset;

window.onscroll = function() {
  var currentScrollPos = window.pageYOffset;
  if (prevScrollpos+350 > currentScrollPos ) {
	document.getElementById("ns_burger").classList.add("burger-show");
    document.getElementById("ns_burger").classList.remove("burger-hide");
	
	document.getElementById("ns_cta_phone_bottom").classList.add("nsphone-show");
	document.getElementById("ns_cta_phone_bottom").classList.remove("nsphone-hide");

    var x = document.getElementsByClassName("car-show-content");
    var i;
    for (i = 0; i < x.length; i++) {
    x[i].classList.add("active-car");
    }

    for (i = 0; i < x.length; i++) {
    x[i].classList.remove("inactive-car");
    }

  } else {
	document.getElementById("ns_burger").classList.add("burger-show");
	document.getElementById("ns_burger").classList.remove("burger-hide");
	
	document.getElementById("ns_cta_phone_bottom").classList.add("nsphone-show");
	document.getElementById("ns_cta_phone_bottom").classList.remove("nsphone-hide");

    var x = document.getElementsByClassName("car-show-content");
    var i;
    for (i = 0; i < x.length; i++) {
    x[i].classList.add("active-car");
    }

    for (i = 0; i < x.length; i++) {
    x[i].classList.remove("inactive-car");
    }

  }
  if (window.scrollY <= 100) { 
	 document.getElementById("ns_burger").classList.add("burger-hide");
	document.getElementById("ns_burger").classList.remove("burger-show");
	
	document.getElementById("ns_cta_phone_bottom").classList.add("nsphone-hide");
	document.getElementById("ns_cta_phone_bottom").classList.remove("nsphone-show");

    var x = document.getElementsByClassName("car-show-content");
    var i;
    for (i = 0; i < x.length; i++) {
    x[i].classList.add("inactive-car");
    }

    for (i = 0; i < x.length; i++) {
    x[i].classList.remove("active-car");
    }

  }
  prevScrollpos = prevScrollpos;
} 


$('#ns_burger').on('click', function(){
    $('.ns-burger-icon').toggleClass('active');
    $('#ns_burger_menu') .toggleClass('active');
    $('body').toggleClass('burger-body');
    $('.ns-burger-icon').attr('aria-expanded', $('#ns_burger_menu').hasClass('active'));
})


$(document).ready(function(){
$('ul.ontop-menu li.menu-unclickable').click( function(){
    if ( $(this).hasClass('active') ) {
        $(this).removeClass('active');
    } else {
        $('li.menu-unclickable.active').removeClass('active');
        $(this).addClass('active');    
    }
});
});


$(document).scroll(function () {
    var y = $(this).scrollTop();
    if (y > 650 && y < 2500) {
        $('.c-bg-content').show();
		$('.c-bg-content-2').show();
    } else {
        $('.c-bg-content').hide();
	    $('.c-bg-content-2').show();
    }

});


$(document).ready(function(){
  // Add smooth scrolling to all links
  $("a.body").on('click', function(event) {

    // Make sure this.hash has a value before overriding default behavior
    if (this.hash !== "") {
      // Prevent default anchor click behavior
      event.preventDefault();

      // Store hash
      var hash = this.hash;

      // Using jQuery's animate() method to add smooth page scroll
      // The optional number (800) specifies the number of milliseconds it takes to scroll to the specified area
      $('html, body').animate({
        scrollTop: $(hash).offset().top
      }, 800, function(){
   
        // Add hash (#) to URL when done scrolling (default click behavior)
        window.location.hash = hash;
      });
    } // End if
  });
});

// external js: isotope.pkgd.js

// init Isotope
var $grid = $('.grid').isotope({
  itemSelector: '.element-item', transitionDuration: 0
});
// filter functions
var filterFns = {
  // show if number is greater than 50
  numberGreaterThan50: function() {
    var number = $(this).find('.number').text();
    return parseInt( number, 10 ) > 50;
  },
  // show if name ends with -ium
  ium: function() {
    var name = $(this).find('.name').text();
    return name.match( /ium$/ );
  }
};
// bind filter button click
$('.filters-button-group').on( 'click', 'button', function() {
  var filterValue = $( this ).attr('data-filter');
  // use filterFn if matches value
  filterValue = filterFns[ filterValue ] || filterValue;
  $grid.isotope({ filter: filterValue });
});
// change is-checked class on buttons
$('.button-group').each( function( i, buttonGroup ) {
  var $buttonGroup = $( buttonGroup );
  $buttonGroup.on( 'click', 'button', function() {
    $buttonGroup.find('.is-checked').removeClass('is-checked');
    $( this ).addClass('is-checked');
  });
});

$(function () {
    var odkazy = document.querySelectorAll('.sticky-menu-side a[href^="#"]');
    if (!odkazy.length) {
        return;
    }
    var casti = Array.prototype.map.call(odkazy, function (odkaz) {
        return document.getElementById(odkaz.getAttribute('href').slice(1));
    });
    function oznac() {
        var aktivny = 0;
        casti.forEach(function (cast, i) {
            if (cast && cast.getBoundingClientRect().top < 160) {
                aktivny = i;
            }
        });
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
            casti.forEach(function (cast, i) {
                if (cast && cast.getBoundingClientRect().top < window.innerHeight) {
                    aktivny = i;
                }
            });
        }
        Array.prototype.forEach.call(odkazy, function (odkaz, i) {
            odkaz.classList.toggle('je-aktivny', i === aktivny);
        });
    }
    window.addEventListener('scroll', oznac, { passive: true });
    oznac();
});
