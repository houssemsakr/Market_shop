import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ListProductsRoutingModule } from './list-products-routing.module';
import { ListProductsComponent } from './list-products/list-products.component';
import { RouterModule } from '@angular/router';


@NgModule({
  declarations: [
    ListProductsComponent
  ],
  imports: [
    CommonModule,
    ListProductsRoutingModule,
    RouterModule
  ]
})
export class ListProductsModule { }
