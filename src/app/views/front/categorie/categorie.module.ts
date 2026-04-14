import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { CategorieRoutingModule } from './categorie-routing.module';
import { CategorieComponent } from './categorie/categorie.component';
import { FormsModule } from '@angular/forms';


@NgModule({
  declarations: [
    CategorieComponent
  ],
  imports: [
    CommonModule,
    CategorieRoutingModule,
     FormsModule,
  ]
})
export class CategorieModule { }
