import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MyOrderRoutingModule } from './my-order-routing.module';
import { MyOrderComponent } from './my-order/my-order.component';
import { FormsModule } from '@angular/forms';


@NgModule({
  declarations: [
    MyOrderComponent
  ],
  imports: [
    CommonModule,
    MyOrderRoutingModule,
    FormsModule
  ]
})
export class MyOrderModule { }
