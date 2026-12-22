masonry();
$(function () {
    offCanvas();
    lightbox();
    carousels();
    utils();
    highlightCurrentPage();
    makeImagesResponsive();
    spoolTypeFilter();
});
function highlightCurrentPage() {
  $("a[href='" + location.href + "']").parent().addClass("active");
}
function makeImagesResponsive() {
    $("img").addClass("img-responsive");
}
/* =========================================
 *  carousels
 *  =======================================*/
function carousels() {
    $('#main-slider').owlCarousel({
	navigation: true, // Show next and prev buttons
	slideSpeed: 300,
	paginationSpeed: 400,
	autoPlay: true,
	stopOnHover: true,
	singleItem: true,
	afterInit: ''
    });
}
/* =========================================
 *  masonry
 *  =======================================*/
function masonry() {
    var $grid = $('.grid').masonry({
        itemSelector: ".masonry-item"
    });
    $grid.imagesLoaded().progress(function () {
        $grid.masonry('layout');
    });
}
/* =========================================
 *  Off-canvas menu
 *  =======================================*/
function offCanvas() {
    $(document).ready(function () {
        $('[data-toggle="offcanvas"]').click(function () {
            $('.row-offcanvas').toggleClass('active')
        });
    });
}
/* =========================================
 *  lightbox
 *  =======================================*/
function lightbox() {
    $(document).delegate('*[data-toggle="lightbox"]', 'click', function (event) {
        event.preventDefault();
        $(this).ekkoLightbox();
    });
}
/* =========================================
 *  utils
 *  =======================================*/
function utils() {
    /* tooltips */
    $('[data-toggle="tooltip"]').tooltip();
    /* click on the box activates the radio */
    $('#checkout').on('click', '.box.shipping-method, .box.payment-method', function (e) {
        var radio = $(this).find(':radio');
        radio.prop('checked', true);
    });
    /* click on the box activates the link in it */
    $('.box.clickable').on('click', function (e) {
        window.location = $(this).find('a').attr('href');
    });
    /* external links in new window*/
    $('.external').on('click', function (e) {
        e.preventDefault();
        window.open($(this).attr("href"));
    });
    /* animated scrolling */
    $('.scroll-to').click(function (event) {
        event.preventDefault();
        var full_url = this.href;
        var parts = full_url.split("#");
        var trgt = parts[1];
        $('body').scrollTo($('#' + trgt), 800, {offset: -80});
    });
}
/* =========================================
 *  spool type filter + title search
 *  =======================================*/
function editDistanceAtMost1(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
        if (a[i] === b[j]) { i++; j++; continue; }
        if (++edits > 1) return false;
        if (a.length > b.length) i++;
        else if (a.length < b.length) j++;
        else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
}

function words(s) {
    return s.toLowerCase().split(/[^a-z0-9+]+/).filter(Boolean);
}

function isAnchoredSubsequence(t, w) {
    if (t[0] !== w[0]) return false;
    var j = 0;
    for (var i = 0; i < w.length && j < t.length; i++) {
        if (w[i] === t[j]) j++;
    }
    return j === t.length;
}

// Every query token must match a word: as its prefix, as letters in order from its first letter (kng -> kingroon),
// or (4+ letters/digits, so pla+ never typo-matches pla) within one typo of the word or its same-length prefix.
function fuzzyMatch(query, text) {
    var textWords = words(text);
    return words(query).every(function (t) {
        return textWords.some(function (w) {
            return w.startsWith(t) || isAnchoredSubsequence(t, w) || (t.replace(/\+/g, "").length >= 4 &&
                (editDistanceAtMost1(t, w) || editDistanceAtMost1(t, w.slice(0, t.length))));
        });
    });
}

function spoolTypeFilter() {
    var $container = $('#spool-type-filter-container');
    if ($container.length === 0) {
        return;
    }
    var $options = $container.find('a');
    var $search = $('#spool-search');
    // shortcut: linear scan of DOM cards, fine to a few hundred spools; upgrade to a prebuilt index (Hugo JSON output + Fuse.js) if the list grows past that
    var cards = $('[data-spool-type]').map(function () {
        return { $el: $(this), type: $(this).data('spool-type') || '', title: $(this).find('h4').text() };
    }).get();
    var currentType = '', currentQuery = '';

    function applyFilters(type, query, historyMode) {
        if (type === currentType && query === currentQuery) {
            return;
        }
        currentType = type;
        currentQuery = query;

        $options.closest('li').removeClass('active');
        $options.filter(`[href="#${type}"]`).parent().addClass('active');
        if ($search.val() !== query) {
            $search.val(query);
        }

        var visible = 0;
        cards.forEach(function (c) {
            var show = (!type || c.type === type) && (!query.trim() || fuzzyMatch(query, c.title));
            c.$el.toggle(show).toggleClass('masonry-item', show);
            if (show) visible++;
        });
        $('#spool-search-empty').prop('hidden', visible > 0);
        $('.grid').masonry('reloadItems').masonry('layout');

        if (historyMode) {
            var url = new URL(window.location);
            type ? url.searchParams.set('spool_type', type) : url.searchParams.delete('spool_type');
            query ? url.searchParams.set('q', query) : url.searchParams.delete('q');
            window.history[historyMode]({}, '', url);
        }
    }

    function updateFromUrl() {
        var url = new URL(window.location);
        applyFilters(url.searchParams.get('spool_type') || '', url.searchParams.get('q') || '');
    }

    $options.click(function (e) {
        e.preventDefault();
        applyFilters($(this).attr('href').replace('#', ''), currentQuery, 'pushState');
    });
    // replaceState so each keystroke doesn't add a history entry
    $search.on('input', function () {
        applyFilters(currentType, this.value, 'replaceState');
    });

    updateFromUrl();
    window.addEventListener('popstate', updateFromUrl);
}
/* product detail gallery */
function productDetailGallery(confDetailSwitch) {
    $('.thumb:first').addClass('active');
    timer = setInterval(autoSwitch, confDetailSwitch);
    $(".thumb").click(function (e) {
        switchImage($(this));
        clearInterval(timer);
        timer = setInterval(autoSwitch, confDetailSwitch);
        e.preventDefault();
    }
    );
    $('#mainImage').hover(function () {
        clearInterval(timer);
    }, function () {
        timer = setInterval(autoSwitch, confDetailSwitch);
    });
    function autoSwitch() {
        var nextThumb = $('.thumb.active').closest('div').next('div').find('.thumb');
        if (nextThumb.length == 0) {
            nextThumb = $('.thumb:first');
        }
        switchImage(nextThumb);
    }
    function switchImage(thumb) {
        $('.thumb').removeClass('active');
        var bigUrl = thumb.attr('href');
        thumb.addClass('active');
        $('#mainImage img').attr('src', bigUrl);
    }
}
/* product detail sizes */
function productDetailSizes() {
    $('.sizes a').click(function (e) {
        e.preventDefault();
        $('.sizes a').removeClass('active');
        $('.size-input').prop('checked', false);
        $(this).addClass('active');
        $(this).next('input').prop('checked', true);
    });
}
$.fn.alignElementsSameHeight = function () {
    $('.same-height-row').each(function () {
        var maxHeight = 0;
        var children = $(this).find('.same-height');
        children.height('auto');
        if ($(window).width() > 768) {
            children.each(function () {
                if ($(this).innerHeight() > maxHeight) {
                    maxHeight = $(this).innerHeight();
                }
            });
            children.innerHeight(maxHeight);
        }
        maxHeight = 0;
        children = $(this).find('.same-height-always');
        children.height('auto');
        children.each(function () {
            if ($(this).height() > maxHeight) {
                maxHeight = $(this).innerHeight();
            }
        });
        children.innerHeight(maxHeight);
    });
}
$(window).load(function () {
    windowWidth = $(window).width();
    $(this).alignElementsSameHeight();
});
$(window).resize(function () {
    newWindowWidth = $(window).width();
    if (windowWidth !== newWindowWidth) {
        setTimeout(function () {
            $(this).alignElementsSameHeight();
        }, 205);
        windowWidth = newWindowWidth;
    }
});
