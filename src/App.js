import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function BreakfastApp() {
  const validRooms = ["101","102","103","104","105","106","107","108"];
  const roomLimits = {101:2,102:2,103:2,104:2,105:4,106:2,107:2,108:4};
  const deliveryTimes = ["08:00","09:00","10:00"];
  const appUrl = window.location.origin;

  // --- State ---
  const [roomInput, setRoomInput] = useState("");
  const [room, setRoom] = useState(""); // guest's room
  const [menus, setMenus] = useState([]);
  const [orders, setOrders] = useState({});
  const [guestOrders, setGuestOrders] = useState({});
  const [admin, setAdmin] = useState(false);
  const [pin, setPin] = useState("");
  const [date, setDate] = useState("");
  const [newMenuName, setNewMenuName] = useState("");
  const [newMenuItems, setNewMenuItems] = useState("");
  const [qrCodes, setQrCodes] = useState({});

  // --- Initialization ---
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate()+1);
    setDate(tomorrow.toISOString().split("T")[0]);

    const savedMenus = JSON.parse(localStorage.getItem("menus")) || [];
    setMenus(savedMenus);

    const savedOrders = JSON.parse(localStorage.getItem("orders")) || {};
    setOrders(savedOrders);

    // QR login
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get("room");
    if(roomParam && validRooms.includes(roomParam)){
      setRoom(roomParam); // instant guest login
    }
  }, []);

  // --- Helper to save orders ---
  const saveOrders = (updatedOrders) => {
    setOrders(updatedOrders);
    localStorage.setItem("orders", JSON.stringify(updatedOrders));
  };

  // --- Guest actions ---
  const handleGuestOrder = (menu) => {
    if(!room) return alert("Please select a valid room.");
    const limit = roomLimits[room] || 1;
    const currentOrders = guestOrders[room] || orders[date]?.[room] || [];
    if(currentOrders.find(o=>o.menu === menu.name)) return; // already selected
    if(currentOrders.length >= limit) return alert(`Max ${limit} menus for this room.`);

    const newOrders = [...currentOrders, {menu:menu.name, quantity:1, time:deliveryTimes[0]}];
    const updatedOrders = {...orders};
    if(!updatedOrders[date]) updatedOrders[date]={};
    updatedOrders[date][room] = newOrders;
    saveOrders(updatedOrders);
    setGuestOrders({...guestOrders, [room]: newOrders});
  };

  const handleQuantityChange = (menuName, qty) => {
    const currentOrders = guestOrders[room] || orders[date]?.[room] || [];
    const index = currentOrders.findIndex(o=>o.menu===menuName);
    if(index>=0){
      currentOrders[index].quantity = parseInt(qty);
      const updatedOrders = {...orders};
      updatedOrders[date][room] = currentOrders;
      saveOrders(updatedOrders);
      setGuestOrders({...guestOrders, [room]: currentOrders});
    }
  };

  const handleTimeChange = (menuName, time) => {
    const currentOrders = guestOrders[room] || orders[date]?.[room] || [];
    const index = currentOrders.findIndex(o=>o.menu===menuName);
    if(index>=0){
      currentOrders[index].time = time;
      const updatedOrders = {...orders};
      updatedOrders[date][room] = currentOrders;
      saveOrders(updatedOrders);
      setGuestOrders({...guestOrders, [room]: currentOrders});
    }
  };

  const removeGuestOrder = (menuName) => {
    const currentOrders = guestOrders[room] || orders[date]?.[room] || [];
    const newOrders = currentOrders.filter(o=>o.menu!==menuName);
    const updatedOrders = {...orders};
    updatedOrders[date][room] = newOrders;
    saveOrders(updatedOrders);
    setGuestOrders({...guestOrders, [room]: newOrders});
  };

  // --- Admin actions ---
  const handleMenuAdd = () => {
    if(!newMenuName) return alert("Menu name required");
    const items = newMenuItems.split(",").map(i=>i.trim()).filter(Boolean);
    const updated = [...menus, {name:newMenuName, items}];
    setMenus(updated);
    localStorage.setItem("menus", JSON.stringify(updated));
    setNewMenuName(""); setNewMenuItems("");
  };

  const handleMenuDelete = idx => {
    const updated = menus.filter((_,i)=>i!==idx);
    setMenus(updated);
    localStorage.setItem("menus", JSON.stringify(updated));
  };

  const exportCSV = date => {
    if(!orders[date]) return alert("No orders for this date");
    const rows = ["Room,Menu,Time,Quantity"];
    Object.entries(orders[date]).forEach(([r, roomOrders]) => {
      roomOrders.forEach(o=>rows.push(`${r},${o.menu},${o.time},${o.quantity}`));
    });
    const blob = new Blob([rows.join("\n")], {type:"text/csv"});
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href=url; a.download=`orders_${date}.csv`; a.click();
  };

  // --- QR codes ---
  const generateQRCodes = async () => {
    const codes = {};
    for(let r of validRooms){
      codes[r] = await QRCode.toDataURL(`${appUrl}?room=${r}`);
    }
    setQrCodes(codes);
  };

  const printQRCodes = () => {
    const printWindow = window.open("", "_blank");
    printWindow.document.write("<html><head><title>QR Codes</title></head><body>");
    printWindow.document.write("<h1 style='text-align:center;font-family:Arial;'>Breakfast App QR Codes</h1>");
    printWindow.document.write('<div style="display:flex; flex-wrap:wrap; justify-content:center;">');
    Object.entries(qrCodes).forEach(([room, dataUrl])=>{
      printWindow.document.write(`
        <div style="width:200px; margin:20px; text-align:center; font-family:Arial; border:1px solid #ccc; border-radius:10px; box-shadow:2px 2px 5px rgba(0,0,0,0.2); padding:10px;">
          <img src="/NOEMIE_LOGO.png" style="width:100px; margin-bottom:10px;" alt="Logo"/>
          <h4 style="margin:5px 0;">Room ${room}</h4>
          <p style="margin:5px 0; font-weight:bold;">Scan to Order Breakfast</p>
          <img src="${dataUrl}" style="width:150px;"/>
        </div>
      `);
    });
    printWindow.document.write("</div></body></html>");
    printWindow.document.close();
    printWindow.print();
  };

  // --- Guest view ---
  if(room && !admin){
    const maxMenus = roomLimits[room] || 1;
    const currentOrders = orders[date]?.[room] || [];
    return (
      <div style={{padding:"20px",fontFamily:"Arial"}}>
        <img src="/NOEMIE_LOGO.png" alt="Noemie Logo" style={{maxWidth:"200px",marginBottom:"20px"}}/>
        <h2>Breakfast Order - Room {room}</h2>
        <p>Select date: <input type="date" value={date} onChange={e=>setDate(e.target.value)}/></p>

        {menus.length===0 && <p>No menus available.</p>}

        {menus.map((menu,i)=>(
          <div key={i} style={{border:"1px solid #ccc",padding:"10px",marginBottom:"10px"}}>
            <h3>{menu.name}</h3>
            <ul>{menu.items.map((item,idx)=><li key={idx}>{item}</li>)}</ul>
            <button onClick={()=>handleGuestOrder(menu)}>
              {currentOrders.find(o=>o.menu===menu.name) ? "Edit" : "Select"}
            </button>
          </div>
        ))}

        {currentOrders.length>0 && (
          <div style={{marginTop:"20px"}}>
            <h3>Your Selections</h3>
            {currentOrders.map((o,i)=>(
              <div key={i}>
                {o.menu} x
                <select value={o.quantity} onChange={e=>handleQuantityChange(o.menu,e.target.value)}>
                  {Array.from({length:maxMenus},(_,idx)=><option key={idx+1} value={idx+1}>{idx+1}</option>)}
                </select>
                at
                <select value={o.time} onChange={e=>handleTimeChange(o.menu,e.target.value)}>
                  {deliveryTimes.map(t=><option key={t} value={t}>{t}</option>)}
                </select>
                <button onClick={()=>removeGuestOrder(o.menu)}>Remove</button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // --- Admin view ---
  if(admin){
    return (
      <div style={{padding:"20px",fontFamily:"Arial"}}>
        <img src="/NOEMIE_LOGO.png" alt="Noemie Logo" style={{maxWidth:"200px",marginBottom:"20px"}}/>
        <h2>Admin Panel</h2>

        <div>
          <h3>Add Menu</h3>
          <input placeholder="Menu Name" value={newMenuName} onChange={e=>setNewMenuName(e.target.value)} style={{marginRight:"10px"}}/>
          <input placeholder="Items (comma separated)" value={newMenuItems} onChange={e=>setNewMenuItems(e.target.value)} style={{marginRight:"10px"}}/>
          <button onClick={handleMenuAdd}>Add Menu</button>
        </div>

        <div style={{marginTop:"20px"}}>
          <h3>Existing Menus (with descriptions)</h3>
          {menus.map((menu,i)=>(
            <div key={i} style={{border:"1px solid #ccc",padding:"10px",marginBottom:"10px"}}>
              <h4>{menu.name}</h4>
              <ul>{menu.items.map((item,idx)=><li key={idx}>{item}</li>)}</ul>
              <button onClick={()=>handleMenuDelete(i)}>Delete</button>
            </div>
          ))}
        </div>

        <div style={{marginTop:"20px"}}>
          <h3>Orders</h3>
          <p>Select date: <input type="date" value={date} onChange={e=>setDate(e.target.value)}/></p>
          <button onClick={()=>exportCSV(date)}>Export CSV</button>
          <ul>
            {orders[date] && Object.entries(orders[date]).map(([r,roomOrders],i)=>(
              <li key={i}><strong>Room {r}:</strong>
                <ul>
                  {roomOrders.map((o,idx)=>(
                    <li key={idx}>{o.menu} x {o.quantity} at {o.time}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>

        <QRCodeGrid rooms={validRooms} qrCodes={qrCodes} generateQRCodes={generateQRCodes} printQRCodes={printQRCodes}/>
      </div>
    )
  }

  // --- Login view ---
  return (
    <div style={{padding:"20px",fontFamily:"Arial"}}>
      <img src="/NOEMIE_LOGO.png" alt="Noemie Logo" style={{maxWidth:"200px",marginBottom:"20px"}}/>
      <h2>Welcome</h2>

      <p>Guest access:</p>
      <input type="text" placeholder="Room number (101-108)" value={roomInput} onChange={e=>setRoomInput(e.target.value)}/>
      <button onClick={()=>{
        if(!validRooms.includes(roomInput)){
          alert("Invalid room. Enter 101-108.");
          setRoomInput("");
          return;
        }
        setRoom(roomInput);
      }}>Enter</button>

      <p style={{marginTop:"20px"}}>Admin access:</p>
      <input type="password" placeholder="PIN" value={pin} onChange={e=>setPin(e.target.value)}/>
      <button onClick={()=>{if(pin==="1234") setAdmin(true); else alert("Wrong PIN");}}>Login</button>
    </div>
  )
}

// --- QR Grid Component ---
function QRCodeGrid({ rooms, qrCodes, generateQRCodes, printQRCodes }) {
  return (
    <div style={{ marginTop: "30px" }}>
      <h3>QR Codes for Rooms</h3>
      <button onClick={generateQRCodes} style={{ marginRight: "10px" }}>Generate QR Codes</button>
      <button onClick={printQRCodes}>Print QR Codes</button>

      <div style={{ display: "flex", flexWrap: "wrap", marginTop: "20px" }}>
        {Object.entries(qrCodes).map(([room, dataUrl]) => (
          <div key={room} style={{
            width: "200px",
            margin: "10px",
            textAlign: "center",
            padding: "10px",
            border: "1px solid #ccc",
            borderRadius: "10px",
            boxShadow: "2px 2px 5px rgba(0,0,0,0.2)"
          }}>
            <img src="/NOEMIE_LOGO.png" style={{ width: "100px", marginBottom: "10px" }} alt="Logo"/>
            <h4 style={{ margin: "5px 0" }}>Room {room}</h4>
            <p style={{ margin: "5px 0", fontWeight: "bold" }}>Scan to Order Breakfast</p>
            <img src={dataUrl} alt={`QR code for room ${room}`} style={{ width: "150px" }}/>
          </div>
        ))}
      </div>
    </div>
  );
}
