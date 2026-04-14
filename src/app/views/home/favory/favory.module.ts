import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FavoryRoutingModule } from './favory-routing.module';
import { FavoryComponent } from './favory/favory.component';
import { ToastrModule } from 'ngx-toastr';
import { FormsModule } from '@angular/forms';

@NgModule({
  declarations: [
    FavoryComponent
  ],
  imports: [
    CommonModule,
    FavoryRoutingModule,
     FormsModule,
    ToastrModule
  ]
})
export class FavoryModule { }
