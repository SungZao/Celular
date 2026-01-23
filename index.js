

const input = document.getElementById('resposta');
const messagesDiv = document.getElementById('messages');

const isAdmin = window.location.pathname.includes('indexadmin.html');
const MESSAGE_TYPE = isAdmin ? 'in' : 'out';


const notifSound = new Audio('notif.mp3');
notifSound.volume = 0.3;

let primeiraCarga = true;

// ENVIO DE MENSAGEM
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && input.value.trim() !== '') {
    e.preventDefault();

    db.collection('messages').add({
      text: input.value,
      type: MESSAGE_TYPE,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    input.value = '';
  }
});


db.collection('messages')
  .orderBy('createdAt')
  .onSnapshot(snapshot => {


    if (primeiraCarga) {
      messagesDiv.innerHTML = '';
      snapshot.forEach(doc => renderMensagem(doc));
      primeiraCarga = false;
      scrollFinal();
      return;
    }

    snapshot.docChanges().forEach(change => {
      if (change.type === 'added') {
        renderMensagem(change.doc);


        const data = change.doc.data();
        if (data.type !== MESSAGE_TYPE) {
          notifSound.play().catch(() => {});
        }

        scrollFinal();
      }
    });
  });


function renderMensagem(doc) {
  const data = doc.data();

  const msg = document.createElement('div');
  msg.classList.add('msg', data.type);
  msg.textContent = data.text;

  messagesDiv.appendChild(msg);
}


function scrollFinal() {
  const chat = document.getElementById('chat');
  chat.scrollTop = chat.scrollHeight;
}


function apagarTodasMensagens() {
  if (!confirm('Tem certeza que deseja apagar TODAS as mensagens?')) return;

  db.collection('messages').get().then(snapshot => {
    const batch = db.batch();
    snapshot.forEach(doc => batch.delete(doc.ref));
    return batch.commit();
  })
  .then(() => {

  })
  .catch(err => {
    console.error('Erro ao apagar mensagens:', err);
  });
}


const statusEl = document.getElementById('statuss');



function toggleOnline() {
  const statusRef = db.collection('system').doc('status');

  statusRef.get().then(doc => {
    const atual = doc.exists ? doc.data().online : false;

    statusRef.set({
      online: !atual
    });
  });
}

db.collection('system')
  .doc('status')
  .onSnapshot(doc => {
    if (!doc.exists) return;

    if (doc.data().online) {
      statusEl.textContent = 'Online';
      statusEl.style.color = '#25D366';
    } else {
      statusEl.textContent = 'Offline';
      statusEl.style.color = '#aaa';
    }
  });

  const nameEl = document.querySelector('.title .name');

db.collection('system')
  .doc('profile')
  .onSnapshot(doc => {
    if (!doc.exists) return;

    nameEl.textContent = doc.data().name;
  });

  function mudarNomeContato() {
  const novoNome = prompt('Digite o novo nome do contato:');
  if (!novoNome || !novoNome.trim()) return;

  db.collection('system')
    .doc('profile')
    .set({
      name: novoNome.trim()
    }, { merge: true });
}

const lockscreen = document.getElementById('lockscreen');
const pinInput = document.getElementById('pinInput');
const pins = document.querySelectorAll('.pin');
const unlockBtn = document.getElementById('unlockBtn');
const lockHint = document.getElementById('lockHint');

let SENHA_CORRETA = null;

db.collection('system')
  .doc('password')
  .onSnapshot(doc => {
    if (!doc.exists) {
      console.error('Documento password NÃO existe');
      return;
    }

    SENHA_CORRETA = doc.data().senha;
  });









let errouUmaVez = false;

lockscreen.addEventListener('click', () => {
  pinInput.focus();
});


// foca automaticamente
window.addEventListener('load', () => {
  pinInput.focus();
});

// atualiza bolinhas
pinInput.addEventListener('input', () => {
  const val = pinInput.value;

  pins.forEach((p, i) => {
    p.classList.toggle('filled', i < val.length);
  });
});

// tentar desbloquear
function tentarUnlock() {


  if (pinInput.value === SENHA_CORRETA) {
    lockscreen.style.animation = 'fadeOut 0.6s ease forwards';
    setTimeout(() => {
      lockscreen.remove();
    }, 600);
  } else {
    pinInput.value = '';
    pins.forEach(p => p.classList.remove('filled'));

    if (!errouUmaVez) {
      lockHint.classList.add('show');
      errouUmaVez = true;
    }

    lockscreen.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-10px)' },
      { transform: 'translateX(10px)' },
      { transform: 'translateX(0)' }
    ], { duration: 300 });
  }
}

unlockBtn.addEventListener('click', () => {
  tentarUnlock();
});



document.addEventListener('keydown', (e) => {
  if (!lockscreen || !document.body.contains(lockscreen)) return;

  if (e.key === 'Enter') {
    e.preventDefault();
    tentarUnlock();
  }
});


