// class YouTubeAdBlocker {
//     constructor() {
//         this.isBlocking = false;
//         this.blockedCount = 0;
//         this.blocklistManager = new BlocklistManager();
//         this._statsInterval = null;

        
//         this.init();
//     }
    
//     async init() {
//         console.log('Khởi tạo YouTube AdBlocker...');
        
//         // Khởi tạo các component
//         await this.blocklistManager.loadBlocklists();
        
//         // Gửi blocklist đã parse tới DNS service (nếu service hỗ trợ updateBlocklist)
//         try {
//             const domains = this.blocklistManager.getAllBlockedDomains();
//             if (window.webOS && window.webOS.service && Array.isArray(domains) && domains.length) {
//                 webos.service.request('luna://com.domain.app.service', {
//                     method: 'updateBlocklist',
//                     parameters: { domains },
//                     onSuccess: (res) => console.log('updateBlocklist ok', res),
//                     onFailure: (res) => console.warn('updateBlocklist failed', res)
//                 });
//             }
//         } catch (e) {
//             console.warn('Không gửi được blocklist tới service:', e);
//         }
        
//         // Bind events
//         this.bindEvents();
        
//         // Cập nhật UI
//         this.updateUI();
        
//         // Kiểm tra quyền
//         await this.checkPermissions();
//     }
    
//     bindEvents() {
//         document.getElementById('toggleBlock').addEventListener('click', () => {
//             this.toggleBlocking();
//         });
        
//         // document.getElementById('updateLists').addEventListener('click', () => {
//         //     this.updateBlocklists();
//         // });
        
//         // document.getElementById('settings').addEventListener('click', () => {
//         //     this.showSettings();
//         // });
//     }
    
//     async toggleBlocking() {
//         if (this.isBlocking) {
//             await this.stopBlocking();
//         } else {
//             await this.startBlocking();
//         }
        
//         this.updateUI();
//     }
    
//     async startBlocking() {
//         try {
//             console.log('Yêu cầu bật chặn quảng cáo...');
            
//             // GỌI LUNA SERVICE ĐỂ BẬT DNS PROXY
//             webos.service.request('luna://com.domain.app.service', {
//                 method: 'start',
//                 onSuccess: (res) => {
//                     console.log('Service response:', res);
//                     this.log('DNS Proxy đã được bật bởi service');
//                     // Cấu hình DNS của hệ thống sau khi service đã chạy
//                     this.configureSystemDNS();
//                     this.isBlocking = true;
//                     this.updateUI();

//                     this.updateUI();

//                 // Bắt đầu poll stats mỗi 2s
//                     this._statsInterval = setInterval(async () => {
//                         webos.service.request('luna://com.domain.app.service', {
//                             method: 'stats',
//                             onSuccess: (r) => {
//                                 if (r && typeof r.blocked === 'number') {
//                                     this.blockedCount = r.blocked;
//                                     this.updateUI();
//                                 }
//                             }
//                         });
//                     }, 2000);
//                 },
//                 onFailure: (res) => {
//                     console.error('Lỗi khi bật service:', res);
//                     this.log(`Lỗi: ${res.errorText}`);
//                 }
//             });

//         } catch (error) {
//             console.error('Lỗi khi bật chặn:', error);
//             this.log(`Lỗi: ${error.message}`);
//         }
//     }
    
//     async stopBlocking() {
//         try {
//             console.log('Yêu cầu tắt chặn quảng cáo...');
            
//             // GỌI LUNA SERVICE ĐỂ TẮT DNS PROXY
//             webos.service.request('luna://com.domain.app.service', {
//                 method: 'stop',
//                 onSuccess: (res) => {
//                     console.log('Service response:', res);
//                     this.log('DNS Proxy đã được tắt bởi service');
//                     // Khôi phục DNS của hệ thống
//                     this.restoreSystemDNS();
//                     this.isBlocking = false;
//                     this.updateUI();

//                     if (this._statsInterval) {
//                     clearInterval(this._statsInterval);
//                     this._statsInterval = null;
//                     }
//                 },
//                 onFailure: (res) => {
//                     console.error('Lỗi khi tắt service:', res);
//                     this.log(`Lỗi: ${res.errorText}`);
//                 }
//             });
            
//         } catch (error) {
//             console.error('Lỗi khi tắt chặn:', error);
//             this.log(`Lỗi: ${error.message}`);
//         }
//     }
    
//     async configureSystemDNS() {
//         // Cấu hình webOS sử dụng DNS local
//         if (window.webOS && window.webOS.service) {
//             const systemService = new window.webOS.Service('luna://com.webos.service.connectionmanager');
            
//             systemService.call('setdns', {
//                 dns: ['127.0.0.1', '8.8.8.8'] // Local proxy làm DNS chính
//             });
//         }
//     }
    
//     async restoreSystemDNS() {
//         // Khôi phục DNS mặc định
//         if (window.webOS && window.webOS.service) {
//             const systemService = new window.webOS.Service('luna://com.webos.service.connectionmanager');
            
//             systemService.call('setdns', {
//                 dns: ['8.8.8.8', '8.8.4.4']
//             });
//         }
//     }
    
//     // async updateBlocklists() {
//     //     try {
//     //         this.log('Đang cập nhật danh sách chặn...');
//     //         await this.blocklistManager.updateBlocklists();
            
//     //         if (this.isBlocking) {
//     //             await this.dnsProxy.reloadBlocklists();
//     //         }
            
//     //         this.updateUI();
//     //         this.log('Đã cập nhật danh sách chặn');
            
//     //     } catch (error) {
//     //         console.error('Lỗi cập nhật:', error);
//     //         this.log(`Lỗi cập nhật: ${error.message}`);
//     //     }
//     // }
    
//     updateUI() {
//         const statusEl = document.getElementById('status');
//         const toggleBtn = document.getElementById('toggleBlock');
//         const blockedCountEl = document.getElementById('blockedCount');
//         const domainCountEl = document.getElementById('domainCount');
        
//         if (this.isBlocking) {
//             statusEl.textContent = 'Đang hoạt động';
//             statusEl.className = 'status active';
//             toggleBtn.textContent = 'Tắt chặn quảng cáo';
//         } else {
//             statusEl.textContent = 'Đã tắt';
//             statusEl.className = 'status inactive';
//             toggleBtn.textContent = 'Bật chặn quảng cáo';
//         }
        
//         blockedCountEl.textContent = this.blockedCount.toLocaleString();
//         domainCountEl.textContent = this.blocklistManager.getTotalDomains().toLocaleString();
//     }
    
//     log(message) {
//         const logContainer = document.getElementById('logContainer');
//         const logEntry = document.createElement('div');
//         logEntry.className = 'log-entry';
//         logEntry.innerHTML = `
//             <span class="timestamp">${new Date().toLocaleTimeString()}</span>
//             <span class="message">${message}</span>
//         `;
        
//         logContainer.insertBefore(logEntry, logContainer.firstChild);
        
//         // Giới hạn số lượng log hiển thị
//         while (logContainer.children.length > 50) {
//             logContainer.removeChild(logContainer.lastChild);
//         }
//     }
    
//     async checkPermissions() {
//         // Kiểm tra quyền truy cập mạng và hệ thống
//         try {
//             if (window.webOS && window.webOS.service) {
//                 // Kiểm tra quyền DNS
//                 const permissionService = new window.webOS.Service('luna://com.webos.service.applicationmanager');
//                 // Implementation tùy theo webOS SDK
//             }
//         } catch (error) {
//             this.log('Cảnh báo: Một số tính năng có thể không hoạt động do thiếu quyền');
//         }
//     }
// }

// // Khởi tạo ứng dụng khi DOM ready
// document.addEventListener('DOMContentLoaded', () => {
//     window.youtubeAdBlocker = new YouTubeAdBlocker();
// });


class YouTubeAdBlocker {
    constructor() {
        this.isBlocking = false;
        this.blockedCount = 0;
        this.blocklistManager = new BlocklistManager();
        this._statsInterval = null;
        
        this.init();
    }
    
    async init() {
        console.log('Khởi tạo YouTube AdBlocker...');
        
        // Khởi tạo các component
        await this.blocklistManager.loadBlocklists();
        
        // Gửi blocklist đã parse tới DNS service
        await this.sendBlocklistToService();
        
        // Bind events
        this.bindEvents();
        
        // Cập nhật UI
        this.updateUI();
        
        // Kiểm tra quyền
        await this.checkPermissions();
    }
    
    async sendBlocklistToService() {
        try {
            const domains = this.blocklistManager.getAllBlockedDomains();
            
            if (!window.webOS || !window.webOS.service) {
                console.warn('webOS service không khả dụng');
                return;
            }
            
            if (!Array.isArray(domains) || domains.length === 0) {
                console.warn('Không có domains để gửi');
                return;
            }
            
            console.log(`Đang gửi ${domains.length} domains tới service...`);
            
            return new Promise((resolve, reject) => {
                window.webOS.service.request('luna://com.domain.app.service', {
                    method: 'updateBlocklist',
                    parameters: { domains },
                    onSuccess: (res) => {
                        console.log('updateBlocklist ok:', res);
                        this.log(`Đã gửi ${domains.length} domains tới service`);
                        resolve(res);
                    },
                    onFailure: (res) => {
                        console.warn('updateBlocklist failed:', res);
                        reject(res);
                    }
                });
            });
        } catch (e) {
            console.warn('Không gửi được blocklist tới service:', e);
        }
    }
    
    bindEvents() {
        const toggleBtn = document.getElementById('toggleBlock');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                this.toggleBlocking();
            });
        }
    }
    
    async toggleBlocking() {
        console.log('toggleBlocking called, current state:', this.isBlocking);
        
        if (this.isBlocking) {
            await this.stopBlocking();
        } else {
            await this.startBlocking();
        }
        
        console.log('After toggle, new state:', this.isBlocking);
        this.updateUI();
    }
    
    async startBlocking() {
        try {
            console.log('Yêu cầu bật chặn quảng cáo...');
            
            if (!window.webOS || !window.webOS.service) {
                throw new Error('webOS service không khả dụng');
            }
            
            this.log('Đang khởi động DNS Proxy...');
            
            return new Promise((resolve, reject) => {
                window.webOS.service.request('luna://com.domain.app.service', {
                    method: 'start',
                    onSuccess: (res) => {
                        console.log('Service start response:', res);
                        this.log('DNS Proxy đã được bật');
                        
                        // Cấu hình DNS của hệ thống
                        this.configureSystemDNS();
                        
                        // Cập nhật state
                        this.isBlocking = true;
                        
                        // Bắt đầu poll stats mỗi 2s
                        this._statsInterval = setInterval(() => {
                            window.webOS.service.request('luna://com.domain.app.service', {
                                method: 'stats',
                                onSuccess: (r) => {
                                    if (r && typeof r.blocked === 'number') {
                                        this.blockedCount = r.blocked;
                                        this.updateUI();
                                    }
                                },
                                onFailure: (e) => console.warn('Stats error:', e)
                            });
                        }, 2000);
                        
                        this.updateUI();
                        resolve(res);
                    },
                    onFailure: (res) => {
                        console.error('Lỗi khi bật service:', res);
                        this.log(`Lỗi: ${res.errorText || 'Không thể khởi động service'}`);
                        reject(new Error(res.errorText || 'Service failed'));
                    }
                });
            });
            
        } catch (error) {
            console.error('Lỗi khi bật chặn:', error);
            this.log(`Lỗi: ${error.message}`);
            this.updateUI();
        }
    }
    
    async stopBlocking() {
        try {
            console.log('Yêu cầu tắt chặn quảng cáo...');
            
            if (!window.webOS || !window.webOS.service) {
                throw new Error('webOS service không khả dụng');
            }
            
            this.log('Đang dừng DNS Proxy...');
            
            return new Promise((resolve, reject) => {
                window.webOS.service.request('luna://com.domain.app.service', {
                    method: 'stop',
                    onSuccess: (res) => {
                        console.log('Service stop response:', res);
                        this.log('DNS Proxy đã được tắt');
                        
                        // Dừng stats polling
                        if (this._statsInterval) {
                            clearInterval(this._statsInterval);
                            this._statsInterval = null;
                        }
                        
                        // Khôi phục DNS
                        this.restoreSystemDNS();
                        
                        // Cập nhật state
                        this.isBlocking = false;
                        
                        this.updateUI();
                        resolve(res);
                    },
                    onFailure: (res) => {
                        console.error('Lỗi khi tắt service:', res);
                        this.log(`Lỗi: ${res.errorText || 'Không thể dừng service'}`);
                        reject(new Error(res.errorText || 'Service failed'));
                    }
                });
            });
            
        } catch (error) {
            console.error('Lỗi khi tắt chặn:', error);
            this.log(`Lỗi: ${error.message}`);
            this.updateUI();
        }
    }
    
    async configureSystemDNS() {
        if (window.webOS && window.webOS.service) {
            try {
                const systemService = new window.webOS.Service('luna://com.webos.service.connectionmanager');
                
                systemService.call('setdns', {
                    dns: ['127.0.0.1', '8.8.8.8']
                });
                
                this.log('Đã cấu hình DNS hệ thống');
            } catch (e) {
                console.error('Lỗi cấu hình DNS:', e);
            }
        }
    }
    
    async restoreSystemDNS() {
        if (window.webOS && window.webOS.service) {
            try {
                const systemService = new window.webOS.Service('luna://com.webos.service.connectionmanager');
                
                systemService.call('setdns', {
                    dns: ['8.8.8.8', '8.8.4.4']
                });
                
                this.log('Đã khôi phục DNS hệ thống');
            } catch (e) {
                console.error('Lỗi khôi phục DNS:', e);
            }
        }
    }
    
    updateUI() {
        const statusEl = document.getElementById('status');
        const toggleBtn = document.getElementById('toggleBlock');
        const blockedCountEl = document.getElementById('blockedCount');
        const domainCountEl = document.getElementById('domainCount');
        
        if (!statusEl || !toggleBtn || !blockedCountEl || !domainCountEl) {
            console.warn('Không tìm thấy elements UI');
            return;
        }
        
        if (this.isBlocking) {
            statusEl.textContent = 'Đang hoạt động';
            statusEl.className = 'status active';
            toggleBtn.textContent = 'Tắt chặn quảng cáo';
        } else {
            statusEl.textContent = 'Đã tắt';
            statusEl.className = 'status inactive';
            toggleBtn.textContent = 'Bật chặn quảng cáo';
        }
        
        blockedCountEl.textContent = this.blockedCount.toLocaleString();
        domainCountEl.textContent = this.blocklistManager.getTotalDomains().toLocaleString();
    }
    
    log(message) {
        const logContainer = document.getElementById('logContainer');
        if (!logContainer) return;
        
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';
        logEntry.innerHTML = `
            <span class="timestamp">${new Date().toLocaleTimeString()}</span>
            <span class="message">${message}</span>
        `;
        
        logContainer.insertBefore(logEntry, logContainer.firstChild);
        
        // Giới hạn số lượng log hiển thị
        while (logContainer.children.length > 50) {
            logContainer.removeChild(logContainer.lastChild);
        }
    }
    
    async checkPermissions() {
        try {
            if (window.webOS && window.webOS.service) {
                const permissionService = new window.webOS.Service('luna://com.webos.service.applicationmanager');
                // Implementation tùy theo webOS SDK
            }
        } catch (error) {
            this.log('Cảnh báo: Một số tính năng có thể không hoạt động do thiếu quyền');
        }
    }
}

// Khởi tạo ứng dụng khi DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.youtubeAdBlocker = new YouTubeAdBlocker();
});