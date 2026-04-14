import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { AuthAdminLayoutComponent } from './layout/auth-admin-layout/auth-admin-layout.component';
import { FrontLayoutComponent } from './layout/front-layout/front-layout.component';
import { HomeLayoutComponent } from './layout/home-layout/home-layout.component';
import { AuthClientLayoutComponent } from './layout/auth-client-layout/auth-client-layout.component';

const routes: Routes = [
{path:'vendor',component:FrontLayoutComponent,children:[
  {path:'',loadChildren:()=>import('./views/admin/dashboard/dashboard.module').then(m=>m.DashboardModule)},
  {path:'dashboard',loadChildren:()=>import('./views/front/dashboard/dashboard.module').then(m=>m.DashboardModule)},
  {path:'notification',loadChildren:()=>import('./views/front/home/home.module').then(m=>m.HomeModule)},
  {path:'categorie',loadChildren:()=>import('./views/front/categorie/categorie.module').then(m=>m.CategorieModule)},
  {path:'orders',loadChildren:()=>import('./views/front/orders/orders.module').then(m=>m.OrdersModule)},
  {path: 'products',loadChildren: () => import('./views/front/products/products.module').then(m => m.ProductsModule) },
 
]},
{path:'admin',component:AdminLayoutComponent,children:[
  {path:'',loadChildren:()=>import('./views/admin/dashboard/dashboard.module').then(m=>m.DashboardModule)},
  {path:'dashboard',loadChildren:()=>import('./views/admin/dashboard/dashboard.module').then(m=>m.DashboardModule)},
  {path:'notification',loadChildren:()=>import('./views/admin/home/home.module').then(m=>m.HomeModule)},
  {path:'categorie',loadChildren:()=>import('./views/admin/categorie/categorie.module').then(m=>m.CategorieModule)},
  {path:'orders',loadChildren:()=>import('./views/admin/orders/orders.module').then(m=>m.OrdersModule)},
  { path: 'products',loadChildren: () => import('./views/admin/products/products.module').then(m => m.ProductsModule)},
 { path: 'users',loadChildren: () => import('./views/admin/users/users.module').then(m => m.UsersModule)},

]},


{path:'vendor/login',component:AuthClientLayoutComponent},
{path:'admin/login',component:AuthAdminLayoutComponent},

{path:'',component:HomeLayoutComponent,children:[
  {path:'',loadChildren:()=>import('./views/home/homepage/homepage.module').then(m=>m.HomepageModule)},
  {path:'signup',loadChildren:()=>import('./views/home/signup/signup.module').then(m=>m.SignupModule)},
  {path:'login',loadChildren:()=>import('./views/home/login/login.module').then(m=>m.LoginModule)},
  {path:'contactus',loadChildren:()=>import('./views/home/contactus/contactus.module').then(m=>m.ContactusModule)},
 
 {path:'favory',loadChildren:()=>import('./views/home/favory/favory.module').then(m=>m.FavoryModule)},
 {path: 'list-products/:id',loadChildren: () => import('./views/home/list-products/list-products.module').then(m => m.ListProductsModule)},
 {path: 'cart',loadChildren: () => import('./views/home/cart/cart.module').then(m => m.CartModule)},
 {path: 'payment',loadChildren: () => import('./views/home/payment/payment.module').then(m => m.PaymentModule)},
 {path: 'order-confirmation/:id',loadChildren: () => import('./views/home/order-confirmation/order-confirmation.module').then(m => m.OrderConfirmationModule)},
 {path: 'product/:id', loadChildren: () => import('./views/home/product-detail/product-detail.module').then(m => m.ProductDetailModule)},
 {path: 'my-orders', loadChildren: () => import('./views/home/my-order/my-order.module').then(m => m.MyOrderModule)}

]},

];
@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
