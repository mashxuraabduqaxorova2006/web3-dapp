import './style.css'
import Web3 from 'web3'
import ABI from '../abi.json'

let web3;
let contract;
let userAccount;

// UI Elements
const connectBtn = document.getElementById('connect-btn');
const contractAddressInput = document.getElementById('contract-address');
const loadContractBtn = document.getElementById('load-contract-btn');
const contractStatus = document.getElementById('contract-status');
const readBtn = document.getElementById('read-btn');
const readResult = document.getElementById('read-result');
const sendBtn = document.getElementById('send-btn');
const newValueInput = document.getElementById('new-value');
const gasLimitInput = document.getElementById('gas-limit');
const gasPriceInput = document.getElementById('gas-price');
const notificationArea = document.getElementById('notification-area');

// Notification helper
function showNotification(message, type = 'error') {
  notificationArea.innerHTML = `
    <div class="notification notif-${type}">
      <strong>${type === 'error' ? 'Xatolik' : 'Muvaffaqiyat'}:</strong> ${message}
    </div>
  `;
  setTimeout(() => {
    notificationArea.innerHTML = '';
  }, 5000);
}

// 1. & 2. MetaMask-ga ulanish va Web3 obyektini yaratish
connectBtn.addEventListener('click', async () => {
  if (window.ethereum) {
    try {
      web3 = new Web3(window.ethereum);
      // MetaMask-dan akkauntlarni so'rash
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      userAccount = accounts[0];
      
      connectBtn.innerHTML = `<span class="btn-icon">✅</span> Ulangan: ${userAccount.substring(0, 6)}...${userAccount.substring(38)}`;
      connectBtn.classList.replace('btn-primary', 'btn-outline');
      
      showNotification('MetaMask muvaffaqiyatli ulandi!', 'success');
      console.log('Foydalanuvchi akkaunti:', userAccount);
    } catch (error) {
      showNotification(error.message, 'error');
      console.error("MetaMask-ga ulanishda xatolik:", error);
    }
  } else {
    showNotification("Brauzeringizda MetaMask o'rnatilmagan! Iltimos uni o'rnating.", 'error');
  }
});

// 3. & 4. ABI va Addres yordamida Kontrakt Obyektini yaratish
loadContractBtn.addEventListener('click', () => {
  if (!web3) {
    return showNotification("Avval MetaMask-ga ulaning!", 'error');
  }

  const contractAddress = contractAddressInput.value.trim();
  if (!contractAddress) {
    return showNotification("Iltimos, kontrakt adresini kiriting!", 'error');
  }

  try {
    // ABI json fayldan import qilingan (yuqorida)
    contract = new web3.eth.Contract(ABI, contractAddress);
    contractStatus.innerText = "Kontrakt muvaffaqiyatli yuklandi!";
    
    // Tugmalarni faollashtirish
    readBtn.disabled = false;
    sendBtn.disabled = false;
    showNotification('Kontrakt obyekti yaratildi!', 'success');
    console.log('Kontrakt obyekti:', contract);
  } catch (error) {
    showNotification(`Kontraktni yuklashda xato: ${error.message}`, 'error');
    console.error(error);
  }
});

// 5. View funksiyani chaqirish (O'qish)
readBtn.addEventListener('click', async () => {
  if (!contract) return;

  try {
    readBtn.innerText = "O'qilmoqda...";
    // call() orqali view/pure funksiyalar chaqiriladi
    const result = await contract.methods.getValue().call();
    readResult.innerText = result.toString();
    console.log("Kontrakt qiymati:", result);
    showNotification("Ma'lumot muvaffaqiyatli o'qildi!", 'success');
  } catch (error) {
    showNotification(`O'qishda xatolik: ${error.message}`, 'error');
    console.error(error);
  } finally {
    readBtn.innerText = "O'qish (Read Info)";
  }
});

// 6, 7 & 8. Tranzaksiya yuborish (Send), Gas limit/price va xatoliklarni ushlash
sendBtn.addEventListener('click', async () => {
  if (!contract || !userAccount) return;

  const numValue = newValueInput.value;
  if (!numValue) {
    return showNotification("Yangi qiymatni kiriting!", 'error');
  }

  try {
    sendBtn.innerText = "Yuborilmoqda...";
    sendBtn.disabled = true;

    // Gas parametrlarini olish va to'g'rilash
    const gasLimit = gasLimitInput.value;
    const gasPriceGwei = gasPriceInput.value;
    const gasPriceWei = web3.utils.toWei(gasPriceGwei, 'gwei');

    // send() orqali tranzaksiya yuborish
    const receipt = await contract.methods.setValue(numValue).send({
      from: userAccount,
      gas: gasLimit,
      gasPrice: gasPriceWei
    });

    console.log("Tranzaksiya muvaffaqiyatli:", receipt);
    showNotification(`Tranzaksiya tasdiqlandi! Hash: ${receipt.transactionHash.substring(0, 15)}...`, 'success');
  } catch (error) {
    // Xatoliklarni ushlash va UI-da ko'rsatish
    let errorMsg = error.message;
    
    // Foydalanuvchi tranzaksiyani bekor qilsa
    if (error.code === 4001) {
      errorMsg = "Siz tranzaksiyani MetaMask-da rad etdingiz.";
    }
    
    showNotification(`Tranzaksiya xatosi: ${errorMsg}`, 'error');
    console.error("Xatolik:", error);
  } finally {
    sendBtn.innerText = "Tranzaksiya Yuborish";
    sendBtn.disabled = false;
  }
});
