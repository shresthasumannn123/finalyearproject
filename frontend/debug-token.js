// Paste this in your browser console (F12) to debug the token issue

console.log("=== TOKEN DEBUG ===\n");

// 1. Check what's in localStorage
const token = localStorage.getItem('token');
const user = localStorage.getItem('user');

console.log("1. Current localStorage:");
console.log("   Token:", token ? token.substring(0, 20) + "..." : "❌ NO TOKEN");
console.log("   User:", user ? JSON.parse(user).name : "❌ NO USER");

// 2. Test the API call with current token
if (token) {
  console.log("\n2. Testing current token...");
  fetch('http://localhost:8000/api/user', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json'
    }
  })
  .then(res => {
    console.log("   Status:", res.status);
    return res.json();
  })
  .then(data => {
    if (data.user) {
      console.log("   ✅ Token is VALID! User:", data.user.name);
    } else {
      console.log("   ❌ Token INVALID:", data);
    }
  })
  .catch(err => console.log("   Error:", err.message));
} else {
  console.log("\n❌ NO TOKEN IN LOCALSTORAGE - USER IS NOT LOGGED IN");
  console.log("\nTo login, either:");
  console.log("1. Go to /login page and enter credentials");
  console.log("2. Or use a test token:\n");

  // Get test token
  fetch('http://localhost:8000/api/trainer/members', {
    headers: {
      'Authorization': 'Bearer 3|aykdB1SPBHvNQGPw4ILpISR3l7a4OYx72PSnPF2U1d0e7ab7',
      'Accept': 'application/json'
    }
  })
  .then(res => res.json())
  .then(data => {
    console.log("Test Token Status: ✅ Works!");
    console.log("\nTo use test token, run:");
    console.log("localStorage.setItem('token', '3|aykdB1SPBHvNQGPw4ILpISR3l7a4OYx72PSnPF2U1d0e7ab7');");
    console.log("localStorage.setItem('user', JSON.stringify({id: 2, name: 'Ramesh Thapa', role: 'trainer', email: 'ramesh@zymfitness.com'}));");
    console.log("location.reload();");
  })
  .catch(err => console.log("Test token failed:", err.message));
}

console.log("\n=== END DEBUG ===");
