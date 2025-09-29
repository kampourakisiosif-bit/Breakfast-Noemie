import React, { useEffect, useState } from "react";
import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
} from "firebase/firestore";

// 🔥 Your Firebase config (replace with your own!)
const firebaseConfig = {
  apiKey: "AIzaSyDNENhcCT1ZfHSOxV5aRGcZz9ArSfgdhC4",
  authDomain: "noemie-breakfast.firebaseapp.com",
  projectId: "noemie-breakfast",
  storageBucket: "noemie-breakfast.firebasestorage.app",
  messagingSenderId: "953017174339",
  appId: "1:953017174339:web:a74a5e261dd7947e8307f6",
  measurementId: "G-9TX7RB6KER"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export default function BreakfastApp() {
  const [room, setRoom] = useState(null);
  const [menus, setMenus] = useState([]);
  const [orders, setOrders] = useState({});
  const [admin, setAdmin] = useState(false);
  const [pin, setPin] = useState("");
  const [date, setDate] = useState("");

  const deliveryTimes = ["08:00", "09:00", "10:00"];

  const roomCapacities = {
    101: 2,
    102: 2,
    103: 2,
    104: 2,
    105: 4,
    106: 2,
    107: 2,
    108: 4,
  };

  useEffect(() => {
    // Default tomorrow's date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setDate(tomorrow.toISOString().split("T")[0]);

    // Check if guest enters via ?room= query
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get("room");
    if (roomParam && roomCapacities[roomParam]) {
      setRoom(roomParam);
    }

    // 🔥 Live listener for menus
    const unsubscribeMenus = onSnapshot(collection(db, "menus"), (snapshot) => {
      const menuList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setMenus(menuList);
    });

    // 🔥 Live listener for orders
    const unsubscribeOrders = onSnapshot(collection(db, "orders"), (snapshot) => {
      const orderData = {};
      snapshot.docs.forEach((doc) => {
        orderData[doc.id] = doc.data();
      });
      setOrders(orderData);
    });

    return () => {
      unsubscribeMenus();
      unsubscribeOrders();
    };
  }, []);

  // ---------------- ADMIN ACTIONS ----------------
  const handleMenuAdd = async (name, description) => {
    const newMenuRef = doc(collection(db, "menus"));
    await setDoc(newMenuRef, { name, description });
  };

  const handleMenuDelete = async (id) => {
    await deleteDoc(doc(db, "menus", id));
  };

  const exportCSV = (selectedDate) => {
    const rows = ["Room,Menu,Time,Quantity"];
    Object.entries(orders).forEach(([orderId, order]) => {
      if (order.date === selectedDate) {
        rows.push(
          `${order.room},${order.menuName},${order.time},${order.quantity}`
        );
      }
    });
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders_${selectedDate}.csv`;
    a.click();
  };

  // ---------------- GUEST ACTIONS ----------------
  const handleOrder = async (menu, time, quantity) => {
    const orderId = `${date}_${room}`;
    await setDoc(doc(db, "orders", orderId), {
      date,
      room,
      menuName: menu.name,
      time,
      quantity,
    });
    alert("Order saved!");
  };

  // ---------------- RENDER ----------------
  if (room && !admin) {
    const maxGuests = roomCapacities[room] || 1;
    const [time, setTime] = useState(deliveryTimes[0]);

    return (
      <div style={{ padding: "20px", fontFamily: "Arial" }}>
        <img
          src="/NOEMIE_LOGO.png"
          alt="Noemie Logo"
          style={{ maxWidth: "200px", marginBottom: "20px" }}
        />
        <h2>Breakfast Order - Room {room}</h2>

        <p>
          Select date:{" "}
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </p>

        <div>
          {menus.length === 0 && <p>No menus available.</p>}
          {menus.map((menu) => (
            <div
              key={menu.id}
              style={{
                border: "1px solid #ddd",
                padding: "10px",
                marginBottom: "10px",
              }}
            >
              <strong>{menu.name}</strong>
              <p>{menu.description}</p>
              <select id={`quantity-${menu.id}`}>
                {Array.from({ length: maxGuests }, (_, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {idx + 1}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  const qty = document.getElementById(
                    `quantity-${menu.id}`
                  ).value;
                  handleOrder(menu, time, qty);
                }}
              >
                Order
              </button>
            </div>
          ))}
        </div>

        <div style={{ marginTop: "20px" }}>
          <p>Delivery Time:</p>
          <select value={time} onChange={(e) => setTime(e.target.value)}>
            {deliveryTimes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  if (admin) {
    return (
      <div style={{ padding: "20px", fontFamily: "Arial" }}>
        <img
          src="/NOEMIE_LOGO.png"
          alt="Noemie Logo"
          style={{ maxWidth: "200px", marginBottom: "20px" }}
        />
        <h2>Admin Panel</h2>

        <div>
          <h3>Menus</h3>
          <input id="newMenuName" placeholder="Menu name" />
          <input id="newMenuDesc" placeholder="Menu description" />
          <button
            onClick={() => {
              const name = document.getElementById("newMenuName").value;
              const desc = document.getElementById("newMenuDesc").value;
              if (name) handleMenuAdd(name, desc);
            }}
          >
            Add Menu
          </button>
          <ul>
            {menus.map((menu) => (
              <li key={menu.id}>
                <strong>{menu.name}</strong> – {menu.description}{" "}
                <button onClick={() => handleMenuDelete(menu.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3>Orders</h3>
          <p>
            Select date:{" "}
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </p>
          <button onClick={() => exportCSV(date)}>Export CSV</button>
          <ul>
            {Object.entries(orders)
              .filter(([_, order]) => order.date === date)
              .map(([id, order]) => (
                <li key={id}>
                  Room {order.room}: {order.menuName} x{order.quantity} at{" "}
                  {order.time}
                </li>
              ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px", fontFamily: "Arial" }}>
      <img
        src="/NOEMIE_LOGO.png"
        alt="Noemie Logo"
        style={{ maxWidth: "200px", marginBottom: "20px" }}
      />
      <h2>Welcome</h2>
      <p>Guest access:</p>
      <input
        type="number"
        placeholder="Enter room number"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            const value = e.target.value;
            if (roomCapacities[value]) {
              setRoom(value);
            } else {
              alert("Invalid room number (101–108 only)");
            }
          }
        }}
      />
      <p>Admin access:</p>
      <input
        type="password"
        placeholder="Enter PIN"
        value={pin}
        onChange={(e) => setPin(e.target.value)}
      />
      <button
        onClick={() => {
          if (pin === "1234") setAdmin(true);
          else alert("Wrong PIN");
        }}
      >
        Login
      </button>
    </div>
  );
}
