document.documentElement.classList.add('js');
window.addEventListener('DOMContentLoaded', () => {
  const cl = document.documentElement.classList;
  if (!cl.contains('siap')) cl.remove('js');
});
