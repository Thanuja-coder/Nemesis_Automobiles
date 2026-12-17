import { $, logo, panel } from './ui.mjs'
export function login(popup, signup = false) {
  popup(
    `<div class="authphoto">${logo}<div>Supplier workspace</div></div>
    <div class="authform"><h2>${signup ? 'Create your account' : 'Welcome back'}</h2><form id="${signup ? 'signup' : 'login'}">
    ${signup ? '<p>Use the invitation issued by your administrator to join as a procurement manager.</p><label>Invitation code<input name="invite" required maxlength="120" autocomplete="off"></label>' : '<label>Account<select name="role"><option value="manager">Procurement manager</option><option value="admin">Administrator</option><option value="member">Invited manager</option></select></label>'}
    <label id="emailwrap" ${signup ? '' : 'hidden'}>Work email<input type="email" name="email" autocomplete="username" maxlength="100" ${signup ? 'required' : 'disabled'}></label>
    <label>${signup ? 'Password (12 or more characters)' : 'Password'}<input type="password" required maxlength="160" name="password" ${signup ? 'minlength="12" autocomplete="new-password"' : 'autocomplete="current-password"'}></label>
    ${signup ? '' : '<p id="passhelp">Use the password shown at first startup.</p>'}
    <p role="alert"></p><button class="primary">${signup ? 'Create account' : 'Sign in'}</button>
    <button type="button" class="swap" data-do="${signup ? 'login' : 'signup'}">${signup ? 'Already registered? Sign in' : 'Have an invitation? Sign up'}</button></form></div>`,
    'login',
  )
  if (!signup)
    panel.querySelector('select').onchange = (e) => {
      const member = e.target.value === 'member',
        w = $('#emailwrap'),
        field = w.querySelector('input')
      w.hidden = !member
      field.disabled = !member
      field.required = member
      $('#passhelp').hidden = member
    }
  panel.querySelector('input:not(:disabled)').focus()
}
