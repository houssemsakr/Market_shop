// contactus.component.ts

import { Component, OnInit } from "@angular/core";
import { FormControl, Validators } from "@angular/forms";

@Component({
  selector: 'app-contactus',
  templateUrl: './contactus.component.html',
  styleUrls: ['./contactus.component.css']
})
export class ContactusComponent implements OnInit {
  image = "https://images.freeimages.com/images/large-previews/7bc/bald-eagle-1-1400106.jpg";
  loading = false;
  buttonText = "Submit";
  
  nameFormControl = new FormControl("", [
    Validators.required,
    Validators.minLength(4)
  ]);

  emailFormControl = new FormControl("", [
    Validators.required,
    Validators.email
  ]);

  messageFormControl = new FormControl("", [
    Validators.required
  ]);

  constructor() {}

  ngOnInit() {
  
  }

  register() {
   

  }
}
