// Lancé par tools/test-parcours.mjs dans un navigateur neuf (jamais sur ta vraie progression) :
// coupe les rappels surprise (js/rappels.js), qui cacheraient les boutons pendant le test.
try { if (!localStorage.getItem('ng-rappels-v1')) localStorage.setItem('ng-rappels-v1', '{"freq":"jamais"}'); } catch { /* ignore */ }
