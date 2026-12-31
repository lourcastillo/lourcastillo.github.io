(function () {
  var $ = function (id) { return document.getElementById(id); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // Mobile menu
  var menu = $('menu'), nav = $('nav');
  menu.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? 'Close' : 'Menu';
  });

  // Pinned article: the header sticks right below the bar, whatever its height
  var pin = $('pin-bar');
  if (pin && window.ResizeObserver) {
    new ResizeObserver(function () {
      document.documentElement.style.setProperty('--pin', pin.offsetHeight + 'px');
    }).observe(pin);
  }

  // Article videos: a big button over the picture. Without it, the first click only
  // works on the small triangle, because the video is not loaded until someone plays it
  var videos = [].slice.call(document.querySelectorAll('.vids video, .film video'));
  videos.forEach(function (v) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'vid-play';
    b.setAttribute('aria-label', 'Play. ' + v.getAttribute('aria-label'));
    b.addEventListener('click', function () { v.play(); v.focus({ preventScroll: true }); });
    v.addEventListener('play', function () {
      b.remove();
      videos.forEach(function (other) { if (other !== v) other.pause(); });
    });
    v.parentNode.insertBefore(b, v.nextSibling);
  });

  // Home: find the bug
  if ($('hunt')) {
    var rounds = [
      { goal: 'This should return the average of a list. Pick the faulty line.', bug: 3,
        code: ['function average(nums) {', '  if (!nums.length) return 0;', '  let total = 0;', '  for (let i = 0; i <= nums.length; i++)', '    total += nums[i];', '  return total / nums.length;', '}'],
        why: 'Got it. With <= the loop reads one item past the end, so the result is NaN.' },
      { goal: 'This test should check that a wrong password is rejected. Pick the faulty line.', bug: 1,
        code: ["test('rejects a wrong password', async () => {", "  const res = login('lour', 'wrong');", '  expect(res.status).toBe(401);', '});'],
        why: 'Got it. login() is async and await is missing, so res is a promise with no status.' },
      { goal: 'This should print the lowest price. Pick the faulty line.', bug: 1,
        code: ['const prices = [9, 10, 2];', 'prices.sort();', "console.log('Lowest:', prices[0]);"],
        why: 'Got it. sort() compares as text by default, so 10 lands before 2.' }
    ], n = 0;
    var draw = function () {
      var r = rounds[n], box = $('hunt-code');
      $('hunt-n').textContent = (n + 1) + ' of ' + rounds.length;
      $('hunt-goal').textContent = r.goal;
      $('hunt-msg').textContent = '';
      $('hunt-next').hidden = true;
      box.textContent = '';
      r.code.forEach(function (line, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = line;
        b.addEventListener('click', function () {
          if (!$('hunt-next').hidden) return;
          if (i !== r.bug) {
            b.className = 'miss';
            $('hunt-msg').textContent = 'That line is fine. Keep looking.';
            return;
          }
          b.className = 'hit';
          $('hunt-msg').textContent = r.why;
          $('hunt-next').textContent = n === rounds.length - 1 ? 'Play again' : 'Next bug';
          $('hunt-next').hidden = false;
        });
        box.appendChild(b);
      });
    };
    $('hunt-next').addEventListener('click', function () {
      n = (n + 1) % rounds.length;
      draw();
      $('hunt-code').firstChild.focus();
    });
    draw();
  }

  // Portfolio: re-run the profile tests
  if ($('again')) {
    var items = [].slice.call(document.querySelectorAll('#tests li'));
    $('again').addEventListener('click', function () {
      $('again').disabled = true;
      items.forEach(function (li) { li.classList.add('off'); });
      $('fill').style.width = '0';
      $('sum').textContent = 'Running…';
      items.forEach(function (li, i) {
        setTimeout(function () {
          li.classList.remove('off');
          $('fill').style.width = (i + 1) * 20 + '%';
          $('sum').textContent = (i + 1) + ' of 5 tests passed';
          if (i === 4) $('again').disabled = false;
        }, 450 * (i + 1));
      });
    });
  }

  // Portfolio: rotating 3D sphere
  if ($('orb')) {
    var cx = $('orb').getContext('2d'), N = 420, pts = [];
    for (var i = 0; i < N; i++) {
      var y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    var spin = function (t) {
      var c = Math.cos(t / 4000), s = Math.sin(t / 4000);
      cx.clearRect(0, 0, 640, 640);
      cx.fillStyle = '#12160c';
      pts.forEach(function (p) {
        var X = p[0] * c + p[2] * s, Z = p[2] * c - p[0] * s, k = 2.6 / (2.6 - Z);
        cx.beginPath();
        cx.arc(320 + X * 210 * k, 320 + p[1] * 210 * k, 1.5 + (Z + 1) * 2, 0, 7);
        cx.fill();
      });
      if (!still) requestAnimationFrame(spin);
    };
    spin(0);
    // Tiles tilt with the mouse
    if (!still && matchMedia('(hover: hover)').matches) {
      document.querySelectorAll('.t').forEach(function (el) {
        el.style.transition = 'transform .15s ease-out';
        el.addEventListener('pointermove', function (e) {
          var b = el.getBoundingClientRect(), m = b.width > 700 ? 3 : 8;
          var x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
          el.style.transform = 'perspective(900px) rotateX(' + -y * m + 'deg) rotateY(' + x * m + 'deg)';
        });
        el.addEventListener('pointerleave', function () { el.style.transform = ''; });
      });
    }
  }
})();
