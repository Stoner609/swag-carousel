import React from "react";
import "./App.css";

import HorizontalScroll from "./component/HorizontalScroll";
// import VirtualScrollListDemo from "./component/VirtualScrollList";
//
import VirtualList from "./component/VirtualList";
// import {
//   ModalManagerProvider,
//   useModalManager,
//   ConfirmModal,
// } from "./component/Modal";

// function DeleteButton() {
//   const { openModal } = useModalManager();

//   const handleClick = async () => {
//     const confirmed = await openModal(ConfirmModal, {
//       title: "Delete item",
//       message: "Are you sure?",
//     });

//     if (!confirmed) return;

//     // delete logic
//   };

//   return <button onClick={handleClick}>Delete</button>;
// }

function App() {
  const users = Array.from({ length: 10000 }, (_, index) => ({
    id: index + 1,
    name: `User ${index + 1}`,
    email: `user${index + 1}@example.com`,
  }));

  return (
    <div className="App">
      <div>
        <h2>Demo</h2>
        <h3>圖片輪播的虛擬渲染，不讓 DOM 隨資料增加</h3>
        <HorizontalScroll />
        {/* <VirtualScrollListDemo /> */}

        <h3>虛擬列表原理：只渲染可視範圍的資料</h3>
        <VirtualList
          items={users}
          itemHeight={48}
          height={400}
          overscan={6}
          renderItem={(user) => (
            <div style={{ height: 48, display: "flex", alignItems: "center" }}>
              {user.name}
            </div>
          )}
        />

        {/* <ModalManagerProvider>
          <DeleteButton />
        </ModalManagerProvider> */}
        {/* <HorizontalScroll />
        <VirtualScrollListDemo /> */}
      </div>
    </div>
  );
}

export default App;
