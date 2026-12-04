import { Routes } from '@angular/router';
import { EmailPage } from './auth/pages/email/email.page';
import { LoginPage } from './auth/pages/login/login.page';

export const routes: Routes = [
  {path:'', component: LoginPage},
  {path:'auth/login', component: LoginPage},
  {path:'forgot-password', component:EmailPage, data:{mode:'forgot'}},
  {path:'reset-password', component:EmailPage, data:{mode:'reset'}},
  {path:'verify-email', component:EmailPage, data:{mode:'verify'}},
  {path:'**', redirectTo:''},
];
