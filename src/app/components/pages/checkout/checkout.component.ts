import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss']
})
export class CheckoutComponent implements OnInit {

  constructor() { }

  orderItems: any[] = [];

  ngOnInit(): void {
    const items = localStorage.getItem('pending_profile');
    if(items) {
      this.orderItems = items ? JSON.parse(items) : [];
      console.log(this.orderItems);
    }
    else {
      console.log('No pending profile found in local storage.');
    }
    
  }
}
