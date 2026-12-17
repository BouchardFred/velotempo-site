// GPX files are processed one at a time. Only the seven fields in summary() leave this page.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let fr = new URLSearchParams(location.search).get('lang') === 'fr';
  const tr = (en, french) => fr ? french : en;
  const num = x => x.toLocaleString(fr ? 'fr-CA' : 'en-CA', {maximumFractionDigits: 1});
  const duration = x => Math.floor(Math.round(x)/60) + ':' + String(Math.round(x)%60).padStart(2,'0');
  const categories = {
    corridor: ['Saint-Antoine','Jacques-Cartier','La Cité','Lac-Leamy','other'],
    direction: ['ottawa','gatineau','other'],
    bike: ['town','road','electric','other']
  };
  const choice = id => categories[id].includes($(id).value) ? $(id).value : 'unspecified';
  let batch = 0, sample = false, results = [], issues = [], loading = 0, total = 0;
  const median = xs => {
    xs.sort((a,b) => a-b);
    return (xs[Math.floor((xs.length-1)/2)] + xs[Math.floor(xs.length/2)])/2;
  };
  function summary() {
    return {
      corridor:choice('corridor'), direction:choice('direction'), bike:choice('bike'),
      sample, count:results.length,
      medianSpeedKmh:Math.round(median(results.map(r => 3600*r.km/r.seconds))),
      medianSlowSecPerKm:5*Math.round(median(results.map(r => r.slowSec/r.km))/5)
    };
  }

  function metric(value, label) {
    const box = document.createElement('div'), number = document.createElement('b');
    number.textContent = value;
    box.append(number,label);
    return box;
  }

  function render() {
    const reasons = {
      limit:tr('Choose 20 files or fewer.', 'Choisissez 20 fichiers ou moins.'),
      size:tr('Over 10 MB', 'Plus de 10 Mo'),
      invalid:tr('Invalid GPX or too many points', 'GPX invalide ou trop de points'),
      time:tr('No usable timed intervals', 'Aucun intervalle de temps exploitable'),
      short:tr('Less than 500 m retained', 'Moins de 500 m retenus'),
      read:tr('File could not be read', 'Lecture du fichier impossible')
    };
    const n = results.length, ready = n > 0 && !loading;
    $('clear').hidden = total === 0;
    $('blank').hidden = total > 0;
    $('report').hidden = !ready;
    $('save').disabled = !ready;
    const status = $('rideStatus');
    status.replaceChildren();
    if (loading) {
      status.textContent = tr('Reading ride ','Lecture du trajet ') + loading + ' / ' + total + '…';
    } else if (total) {
      if (total <= 20) {
        status.textContent = sample ? tr('Three simulated rides', 'Trois trajets simulés')
          : tr('Rides included', 'Trajets retenus') + ' · ' + n + ' / ' + total;
      }
      for (const [key, label] of Object.entries(reasons)) {
        const ids = issues.filter(x => x.reason === key).map(x => x.index);
        if (!ids.length) continue;
        const item = document.createElement('span');
        item.textContent = key === 'limit' ? label : label + ' · ' + tr('File ', 'Fichier ') + ids.join(', ');
        if (status.textContent) status.append(document.createElement('br'));
        status.append(item);
      }
    }
    $('metrics').replaceChildren();
    $('coverage').textContent = '';
    $('observations').replaceChildren();
    $('json').textContent = '';
    if (!ready) return;
    const s = summary();
    $('metrics').append(
      metric(s.medianSpeedKmh+' km/h',tr('Average speed','Vitesse moyenne')),
      metric(s.medianSlowSecPerKm+' s/km',tr('Slow time','Temps lent'))
    );
    const kept = num(results.reduce((sum,r) => sum+r.km,0));
    const excluded = results.reduce((sum,r) => sum+r.excluded,0);
    $('coverage').textContent = kept + tr(' km retained across rides. Gaps and rejected intervals: ',
      ' km retenus au total. Interruptions et intervalles ignorés : ') + excluded + '.';
    for (const r of results) {
      const row = document.createElement('p'), title = document.createElement('b');
      title.textContent = tr('Ride ','Trajet ') + r.index + ' · ' + num(r.fullKm) + ' km · ' +
        duration(r.elapsedSec) + tr(' recorded (min:sec)',' enregistrées (min:s)');
      row.append(title, document.createElement('br'),
        tr('Retained','Retenu')+' · '+num(r.km)+' km · '+duration(r.seconds)+' · '+
        num(3600*r.km/r.seconds)+' km/h · '+Math.round(r.slowSec/r.km)+tr(' s/km slow',' s/km au ralenti'));
      $('observations').append(row);
    }
    $('json').textContent = JSON.stringify(s,null,2);
  }

  function translate() {
    const lang = tr('en','fr');
    VTNav.sync(fr);
    document.querySelectorAll('[data-en][data-fr]').forEach(el => el.textContent = el.dataset[lang]);
    document.querySelectorAll('a.home').forEach(el => el.href = './index.html?lang=' + lang);
    $('language').textContent = tr('FR','EN');
    $('language').lang = tr('fr','en');
    $('language').setAttribute('aria-label',tr('Français','English'));
    render();
  }

  // Generate three synthetic tracks, including low-motion intervals. They follow
  // exactly the same XML parsing, validation and privacy trimming as a file.
  function example(i) {
    const points = [];
    let t = Date.UTC(2020,0,i+1);
    function append(j) {
      const lat = (j*50/6371008.8*180/Math.PI).toFixed(8);
      points.push('<trkpt lat="'+lat+'" lon="0"><time>'+new Date(t).toISOString()+'</time></trkpt>');
    }
    for (let j=0;j<=80;j++) {
      append(j);
      if (j===24 || j===54) {
        t += [15000,25000,40000][i];
        append(j);
      }
      t += [8000,10000,12000][i];
    }
    return '<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="VéloTempo">'+
      '<trk><trkseg>'+points.join('')+'</trkseg></trk></gpx>';
  }

  function reset() {
    batch++;
    results = []; issues = []; total = loading = 0; sample = false;
    $('files').value = '';
    $('observations').closest('details').open = false;
    $('json').closest('details').open = true;
    render();
  }

  async function load(files, simulated) {
    reset();
    const id = batch;
    sample = simulated;
    total = simulated ? 3 : files.length;
    if (total>20) { issues.push({reason:'limit'}); render(); return; }
    for (let i=0; i<total; i++) {
      if (batch !== id) return;
      loading = i+1;
      render();
      if (!simulated && files[i].size > 10000000) {
        issues.push({index:i+1, reason:'size'}); continue;
      }
      try {
        const text = simulated ? example(i) : await files[i].text();
        if (batch !== id) return;
        const metrics = VTGPX.measure(VTGPX.parse(text));
        results.push({...metrics,index:i+1});
      } catch (e) {
        if (batch !== id) return;
        const reason = ['invalid','time','short'].includes(e.message) ? e.message : 'read';
        issues.push({index:i+1,reason});
      }
    }
    loading = 0;
    render();
  }

  $('language').onclick = () => {fr = !fr; translate();};
  $('load').onclick = () => $('files').click();
  $('files').onchange = () => {
    const files = Array.from($('files').files);
    if (files.length) load(files,false);
  };
  $('sample').onclick = () => load([],true);
  $('clear').onclick = () => {
    for (const id of Object.keys(categories)) $(id).value = 'unspecified';
    reset();
  };
  for (const id of Object.keys(categories)) $(id).onchange = render;
  $('save').onclick = () => {
    if (loading || !results.length) return;
    const text = JSON.stringify(summary(),null,2);
    const preview = $('json').closest('details');
    if (!preview.open || $('json').textContent !== text) {
      preview.open = true;
      render();
      preview.scrollIntoView({block:'nearest'});
      $('rideStatus').textContent = tr('Review the summary, then choose Save again.',
        'Vérifiez le résumé, puis cliquez de nouveau sur Enregistrer.');
      return;
    }
    const url = URL.createObjectURL(new Blob([text],{type:'application/json'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = sample ? 'velotempo-demo.json' : 'velotempo.json';
    document.body.append(a);
    a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  translate();
})();
