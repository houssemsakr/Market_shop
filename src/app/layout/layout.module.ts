import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';

import { AdminLayoutComponent } from './admin-layout/admin-layout.component';
import { FrontLayoutComponent } from './front-layout/front-layout.component';
import { AuthAdminLayoutComponent } from './auth-admin-layout/auth-admin-layout.component';
import { AuthClientLayoutComponent } from './auth-client-layout/auth-client-layout.component';
import { HomeLayoutComponent } from './home-layout/home-layout.component';
import { NgZone } from '@angular/core';
import { LoginModule } from '../views/home/login/login.module';
import { SignupModule } from '../views/home/signup/signup.module';
import { ProductsModule } from '../views/front/products/products.module';

@NgModule({
  declarations: [
    AdminLayoutComponent,
    FrontLayoutComponent,
    AuthAdminLayoutComponent,
    AuthClientLayoutComponent,
    HomeLayoutComponent
  ],
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    FontAwesomeModule,
    LoginModule,
    SignupModule
  ],
  exports: [
    AdminLayoutComponent,
    FrontLayoutComponent,
    AuthAdminLayoutComponent,
    AuthClientLayoutComponent,
    HomeLayoutComponent
  ]
})
export class LayoutModule { }
