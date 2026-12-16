
document.addEventListener('submit', (event) => {
    if (event.target.method === 'dialog') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const note = event.target.querySelector('.evl-preview-form-note');
    if (note) note.textContent = 'Demo submission only. No message was sent.';
}, true);
