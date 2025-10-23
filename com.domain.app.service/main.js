// // Import các thư viện cần thiết
// const Service = require('webos-service');
// const DNS = require('dns2');

// // Lấy tham chiếu đến BlocklistManager từ ứng dụng chính
// // Lưu ý: Cách này yêu cầu một chút điều chỉnh để service có thể truy cập
// // logic của blocklist manager. Một cách đơn giản là sao chép logic parse
// // vào đây hoặc đọc trực tiếp từ file.
// const BlocklistManager = require('../js/blocklist-manager.js'); // Điều này có thể cần điều chỉnh đường dẫn

// // Khởi tạo service với tên đã đăng ký trong services.json
// const service = new Service("com.domain.app.service");

// let dnsServer = null; // Biến để giữ server DNS
// let blockedCounter = 0;

// // --- Logic xử lý DNS ---
// const handleDnsRequest = async (request, response, rinfo) => {
//     const [question] = request.questions;
//     const { name } = question;

//     // TODO: Load danh sách chặn ở đây
//     // await blocklistManager.loadBlocklists(); // Cần cơ chế load hiệu quả
//     const isBlocked = false; // Tạm thời, thay bằng logic kiểm tra thật

//     if (isBlocked) {
//         console.log(`[SERVICE] Blocked: ${name}`);
//         // Trả về địa chỉ 0.0.0.0 nếu bị chặn
//         response.answers.push({
//             name: name,
//             type: 'A',
//             data: '0.0.0.0',
//             ttl: 300,
//         });
//         response.send();
//     } else {
//         // Chuyển tiếp nếu không bị chặn (sử dụng upstream resolver)
//         try {
//             const upstreamResponse = await DNS.resolveA(name);
//             if (upstreamResponse.answers.length > 0) {
//                 response.answers.push(...upstreamResponse.answers);
//             }
//             response.send();
//         } catch (error) {
//             console.error(`[SERVICE] Upstream failed for ${name}:`, error);
//             response.header.rcode = 2; // SERVFAIL
//             response.send();
//         }
//     }
// };

// // --- Đăng ký các phương thức mà UI có thể gọi ---

// service.register("stats", (message) => {
//     message.respond({ blocked: blockedCounter });
// });

// // Phương thức để BẮT ĐẦU DNS server
// service.register("start", (message) => {
//     if (dnsServer) {
//         message.respond({ status: "Already running" });
//         return;
//     }

//     try {
//         dnsServer = DNS.createServer(handleDnsRequest);
        
//         // Lắng nghe trên port 5353
//         // Với quyền root, bạn có thể đổi thành port 53
//         dnsServer.listen(5353, '0.0.0.0');
        
//         console.log("[SERVICE] DNS Proxy started on port 5353");
//         message.respond({ status: "Started successfully" });

//     } catch (err) {
//         console.error("[SERVICE] Error starting DNS server:", err);
//         message.respond({ error: "Failed to start server", details: err.message });
//     }
// });

// // Phương thức để DỪNG DNS server
// service.register("stop", (message) => {
//     if (!dnsServer) {
//         message.respond({ status: "Already stopped" });
//         return;
//     }

//     try {
//         dnsServer.close();
//         dnsServer = null;
//         console.log("[SERVICE] DNS Proxy stopped");
//         message.respond({ status: "Stopped successfully" });

//     } catch (err) {
//         console.error("[SERVICE] Error stopping DNS server:", err);
//         message.respond({ error: "Failed to stop server" });
//     }
// });

// dns-proxy/index.js
// ĐÂY LÀ NODE.JS SERVICE - KHÔNG IMPORT VÀO HTML

const Service = require('webos-service');
const dgram = require('dgram');
const dnsPacket = require('dns-packet');

// Khởi tạo service
const service = new Service("com.domain.app.service");

// State
let dnsServer = null;
let blockedDomains = new Set();
let blockedCounter = 0;
const UPSTREAM_DNS = '8.8.8.8';
const DNS_PORT = 5353; // Hoặc 53 nếu có root

// --- Xử lý DNS Query ---
function handleDnsQuery(msg, rinfo) {
    try {
        const request = dnsPacket.decode(msg);
        const [question] = request.questions || [];
        
        if (!question) {
            console.warn('[DNS] No question in request');
            return;
        }
        
        const domain = question.name.toLowerCase();
        console.log(`[DNS] Query: ${domain}`);
        
        // Kiểm tra blocklist
        if (isBlocked(domain)) {
            console.log(`[DNS] BLOCKED: ${domain}`);
            blockedCounter++;
            
            // Trả về 0.0.0.0
            const response = dnsPacket.encode({
                type: 'response',
                id: request.id,
                flags: dnsPacket.RECURSION_DESIRED | dnsPacket.RECURSION_AVAILABLE,
                questions: request.questions,
                answers: [{
                    type: 'A',
                    class: 'IN',
                    name: domain,
                    ttl: 300,
                    data: '0.0.0.0'
                }]
            });
            
            dnsServer.send(response, rinfo.port, rinfo.address);
            return;
        }
        
        // Forward tới upstream DNS
        forwardDnsQuery(msg, request, rinfo);
        
    } catch (error) {
        console.error('[DNS] Error handling query:', error);
    }
}

// Kiểm tra domain có bị chặn không
function isBlocked(domain) {
    if (blockedDomains.has(domain)) {
        return true;
    }
    
    // Kiểm tra parent domains
    const parts = domain.split('.');
    for (let i = 1; i < parts.length; i++) {
        const parentDomain = parts.slice(i).join('.');
        if (blockedDomains.has(parentDomain)) {
            return true;
        }
    }
    
    return false;
}

// Forward query tới upstream DNS
function forwardDnsQuery(originalMsg, request, clientInfo) {
    const upstreamClient = dgram.createSocket('udp4');
    
    // Timeout 5s
    const timeout = setTimeout(() => {
        upstreamClient.close();
        console.warn(`[DNS] Timeout for ${request.questions[0].name}`);
    }, 5000);
    
    upstreamClient.on('message', (response) => {
        clearTimeout(timeout);
        
        // Forward response về client
        dnsServer.send(response, clientInfo.port, clientInfo.address);
        upstreamClient.close();
    });
    
    upstreamClient.on('error', (err) => {
        clearTimeout(timeout);
        console.error('[DNS] Upstream error:', err);
        upstreamClient.close();
    });
    
    // Gửi query tới upstream
    upstreamClient.send(originalMsg, 53, UPSTREAM_DNS);
}

// --- Luna Service Methods ---

// Cập nhật blocklist từ UI
service.register('updateBlocklist', (message) => {
    try {
        const { domains } = message.payload;
        
        if (!Array.isArray(domains)) {
            message.respond({
                returnValue: false,
                errorText: 'Invalid domains parameter'
            });
            return;
        }
        
        blockedDomains = new Set(domains.map(d => d.toLowerCase()));
        console.log(`[SERVICE] Updated blocklist: ${blockedDomains.size} domains`);
        
        message.respond({
            returnValue: true,
            count: blockedDomains.size
        });
        
    } catch (error) {
        console.error('[SERVICE] updateBlocklist error:', error);
        message.respond({
            returnValue: false,
            errorText: error.message
        });
    }
});

// Lấy thống kê
service.register('stats', (message) => {
    message.respond({
        returnValue: true,
        blocked: blockedCounter,
        domains: blockedDomains.size
    });
});

// Bật DNS server
service.register('start', (message) => {
    if (dnsServer) {
        message.respond({
            returnValue: false,
            errorText: 'DNS server already running'
        });
        return;
    }
    
    try {
        dnsServer = dgram.createSocket('udp4');
        
        dnsServer.on('message', handleDnsQuery);
        
        dnsServer.on('error', (err) => {
            console.error('[DNS] Server error:', err);
            dnsServer.close();
            dnsServer = null;
        });
        
        dnsServer.bind(DNS_PORT, '0.0.0.0', () => {
            console.log(`[SERVICE] DNS Proxy listening on port ${DNS_PORT}`);
            message.respond({
                returnValue: true,
                message: `DNS server started on port ${DNS_PORT}`
            });
        });
        
    } catch (error) {
        console.error('[SERVICE] Start error:', error);
        message.respond({
            returnValue: false,
            errorText: error.message
        });
    }
});

// Tắt DNS server
service.register('stop', (message) => {
    if (!dnsServer) {
        message.respond({
            returnValue: false,
            errorText: 'DNS server not running'
        });
        return;
    }
    
    try {
        dnsServer.close(() => {
            console.log('[SERVICE] DNS Proxy stopped');
            dnsServer = null;
            
            message.respond({
                returnValue: true,
                message: 'DNS server stopped'
            });
        });
        
    } catch (error) {
        console.error('[SERVICE] Stop error:', error);
        message.respond({
            returnValue: false,
            errorText: error.message
        });
    }
});

console.log('[SERVICE] DNS Proxy service initialized');