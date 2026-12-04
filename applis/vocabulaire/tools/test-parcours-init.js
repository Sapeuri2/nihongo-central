// Lancé par tools/test-parcours.mjs dans un navigateur neuf (jamais sur ta vraie progression) :
// coupe les rappels surprise (js/rappels.js), qui cacheraient les boutons pendant le test.
try { if (!localStorage.getItem('nv-rappels-v1')) localStorage.setItem('nv-rappels-v1', '{"freq":"jamais"}'); } catch { /* ignore */ }
