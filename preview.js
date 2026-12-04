
document.addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const note = event.target.querySelector('.evl-preview-form-note');
    if (note) note.textContent = 'Demo submission only. No message was sent.';
}, true);

const chat = document.querySelector('#ht-ctc-chat');
if (chat) {
    function showChatNote() {
        let note = document.querySelector('.evl-preview-toast');
        if (!note) {
            note = document.createElement('p');
            note.className = 'evl-preview-toast';
            note.setAttribute('role', 'status');
            document.body.append(note);
        }
        note.textContent = 'WhatsApp is shown here for design review.';
        clearTimeout(showChatNote.timeout);
        showChatNote.timeout = setTimeout(() => note.remove(), 3500);
    }
    chat.addEventListener('click', showChatNote);
    chat.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showChatNote();
        }
    });
}
