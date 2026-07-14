async function loadBookings() {

const response = await fetch("/api/bookings");

const data = await response.json();

const table = document.getElementById("bookingTable");

table.innerHTML = "";

data.bookings.forEach((booking)=>{

table.innerHTML += `

<tr>

<td>${booking.name}</td>

<td>${booking.email}</td>

<td>${booking.phone}</td>

<td>${booking.roomType}</td>

<td>${new Date(booking.createdAt).toLocaleString()}</td>

<td>

<button onclick="deleteBooking('${booking._id}')">

Delete

</button>

</td>

</tr>

`;

});

}

async function deleteBooking(id){

await fetch("/api/bookings/"+id,{
method:"DELETE"
});

loadBookings();

}

loadBookings();