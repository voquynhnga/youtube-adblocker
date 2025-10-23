// class BlocklistManager {
//     constructor() {
//         this.blocklists = new Map();
//         // this.customDomains = new Set();
//     }
    
//     async loadBlocklists() {
//         try {
//             // Load YouTube ads blocklist
//             await this.loadBlocklist('youtube-ads', 'assets/blocklists/youtube-ads.txt');
            
//             // Load general ads blocklist
//             // await this.loadBlocklist('general-ads', 'assets/blocklists/general-ads.txt');
            
//             // Load custom blocklist
//             // await this.loadBlocklist('custom', 'assets/blocklists/custom.txt');
            
//             console.log('Đã load tất cả blocklists');
            
//         } catch (error) {
//             console.error('Lỗi load blocklists:', error);
//         }
//     }
    
//     async loadBlocklist(name, path) {
//         try {
//             const response = await fetch(path);
//             const text = await response.text();
            
//             const domains = this.parseBlocklist(text);
//             this.blocklists.set(name, domains);
            
//             console.log(`Loaded ${domains.size} domains từ ${name}`);
            
//         } catch (error) {
//             console.error(`Lỗi load blocklist ${name}:`, error);
//             this.blocklists.set(name, new Set()); // Empty set as fallback
//         }
//     }
    
//     parseBlocklist(text) {
//         const domains = new Set();
//         const lines = text.split(/\r?\n/);
        
//         for (let line of lines) {
//             const cleaned = line.trim();
            
//             // Skip comments, whitelist markers và empty lines
//             if (!cleaned || cleaned.startsWith('#') || cleaned.startsWith('!') || cleaned.startsWith('@@')) {
//                 continue;
//             }
            
//             let candidate = null;
            
//             // AdBlock format: ||domain[/path]^  => lấy phần domain trước dấu '/' hoặc ':' hoặc '^'
//             if (cleaned.startsWith('||')) {
//                 let part = cleaned.slice(2);
//                 if (part.endsWith('^')) part = part.slice(0, -1);
//                 part = part.split(/[\/:\^?&#]/)[0];
//                 // loại bỏ wildcard tiền tố/subdomain like *.example.com hoặc *example.com
//                 part = part.replace(/^\*+\.?/, '').replace(/\*+/g, '');
//                 candidate = part;
//             }
//             // Hosts format: 0.0.0.0 domain.com  hoặc 127.0.0.1 domain.com
//             else if (/^(?:0\.0\.0\.0|127\.0\.0\.1)\s+/.test(cleaned)) {
//                 const parts = cleaned.split(/\s+/);
//                 if (parts.length >= 2) candidate = parts[1];
//             }
//             // Plain URL/host or patterns with wildcards
//             else {
//                 // loại bỏ scheme nếu có
//                 let part = cleaned.replace(/^[a-zA-Z]+:\/\//, '');
//                 // cắt phần path/params/port
//                 part = part.split(/[\/:\^?&#\s]/)[0];
//                 part = part.replace(/^\*+\.?/, '').replace(/\*+/g, '');
//                 candidate = part;
//             }
            
//             if (candidate && this.isValidDomain(candidate)) {
//                 domains.add(candidate.toLowerCase());
//             }
//         }
        
//         return domains;
//     }
    
//     isValidDomain(domain) {
//         // Basic domain validation
//         const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
//         return domainRegex.test(domain) && domain.length <= 253;
//     }
    
//     // async updateBlocklists() {
//     //     // Download updated blocklists từ internet
//     //     const updates = [
//     //         {
//     //             name: 'youtube-ads',
//     //             url: 'https://raw.githubusercontent.com/kboghdady/youTube_ads_4_pi-hole/master/black.list'
//     //         },
//     //         {
//     //             name: 'general-ads', 
//     //             url: 'https://someonewhocares.org/hosts/zero/hosts'
//     //         }
//     //     ];
        
//     //     for (const update of updates) {
//     //         try {
//     //             const response = await fetch(update.url);
//     //             const text = await response.text();
                
//     //             // Save to local storage hoặc cache
//     //             await this.saveBlocklist(update.name, text);
                
//     //             // Reload blocklist
//     //             const domains = this.parseBlocklist(text);
//     //             this.blocklists.set(update.name, domains);
                
//     //         } catch (error) {
//     //             console.error(`Lỗi update ${update.name}:`, error);
//     //         }
//     //     }
//     // }
    
//     // async saveBlocklist(name, content) {
//     //     // Save blocklist content (trong webOS có thể dùng localStorage hoặc file system)
//     //     try {
//     //         localStorage.setItem(`blocklist_${name}`, content);
//     //     } catch (error) {
//     //         console.error(`Lỗi save blocklist ${name}:`, error);
//     //     }
//     // }
    
//     getAllBlockedDomains() {
//         const allDomains = new Set();
        
//         // Merge tất cả blocklists
//         for (const domains of this.blocklists.values()) {
//             domains.forEach(domain => allDomains.add(domain));
//         }
        
//         // // Add custom domains
//         // this.customDomains.forEach(domain => allDomains.add(domain));
        
//         return Array.from(allDomains);
//     }
    
//     // getTotalDomains() {
//     //     return this.getAllBlockedDomains().length;
//     // }
    
//     // addCustomDomain(domain) {
//     //     if (this.isValidDomain(domain)) {
//     //         this.customDomains.add(domain.toLowerCase());
//     //         this.saveCustomDomains();
//     //         return true;
//     //     }
//     //     return false;
//     // }
    
//     // removeCustomDomain(domain) {
//     //     const removed = this.customDomains.delete(domain.toLowerCase());
//     //     if (removed) {
//     //         this.saveCustomDomains();
//     //     }
//     //     return removed;
//     // }
    
//     // saveCustomDomains() {
//     //     try {
//     //         const domains = Array.from(this.customDomains);
//     //         localStorage.setItem('custom_domains', JSON.stringify(domains));
//     //     } catch (error) {
//     //         console.error('Lỗi save custom domains:', error);
//     //     }
//     // }
    
//     // loadCustomDomains() {
//     //     try {
//     //         const saved = localStorage.getItem('custom_domains');
//     //         if (saved) {
//     //             const domains = JSON.parse(saved);
//     //             this.customDomains = new Set(domains);
//     //         }
//     //     } catch (error) {
//     //         console.error('Lỗi load custom domains:', error);
//     //     }
//     // }
// }



class BlocklistManager {
    constructor() {
        this.blocklists = new Map();
    }
    
    async loadBlocklists() {
        try {
            // Load YouTube ads blocklist
            await this.loadBlocklist('youtube-ads', 'assets/blocklists/youtube-ads.txt');
            
            console.log('Đã load tất cả blocklists');
            
        } catch (error) {
            console.error('Lỗi load blocklists:', error);
        }
    }
    
    async loadBlocklist(name, path) {
        try {
            const response = await fetch(path);
            const text = await response.text();
            
            const domains = this.parseBlocklist(text);
            this.blocklists.set(name, domains);
            
            console.log(`Loaded ${domains.size} domains từ ${name}`);
            
        } catch (error) {
            console.error(`Lỗi load blocklist ${name}:`, error);
            this.blocklists.set(name, new Set());
        }
    }
    
    parseBlocklist(text) {
        const domains = new Set();
        const lines = text.split(/\r?\n/);
        
        for (let line of lines) {
            const cleaned = line.trim();
            
            if (!cleaned || cleaned.startsWith('#') || cleaned.startsWith('!') || cleaned.startsWith('@@')) {
                continue;
            }
            
            let candidate = null;
            
            if (cleaned.startsWith('||')) {
                let part = cleaned.slice(2);
                if (part.endsWith('^')) part = part.slice(0, -1);
                part = part.split(/[\/:\^?&#]/)[0];
                part = part.replace(/^\*+\.?/, '').replace(/\*+/g, '');
                candidate = part;
            }
            else if (/^(?:0\.0\.0\.0|127\.0\.0\.1)\s+/.test(cleaned)) {
                const parts = cleaned.split(/\s+/);
                if (parts.length >= 2) candidate = parts[1];
            }
            else {
                let part = cleaned.replace(/^[a-zA-Z]+:\/\//, '');
                part = part.split(/[\/:\^?&#\s]/)[0];
                part = part.replace(/^\*+\.?/, '').replace(/\*+/g, '');
                candidate = part;
            }
            
            if (candidate && this.isValidDomain(candidate)) {
                domains.add(candidate.toLowerCase());
            }
        }
        
        return domains;
    }
    
    isValidDomain(domain) {
        const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
        return domainRegex.test(domain) && domain.length <= 253;
    }
    
    getAllBlockedDomains() {
        const allDomains = new Set();
        
        for (const domains of this.blocklists.values()) {
            domains.forEach(domain => allDomains.add(domain));
        }
        
        return Array.from(allDomains);
    }
    
    // PHƯƠNG THỨC BỊ THIẾU
    getTotalDomains() {
        return this.getAllBlockedDomains().length;
    }
    
    // Kiểm tra domain có bị chặn không
    isBlocked(domain) {
        const lowerDomain = domain.toLowerCase();
        
        for (const blockedDomains of this.blocklists.values()) {
            if (blockedDomains.has(lowerDomain)) {
                return true;
            }
            
            // Kiểm tra subdomain
            const parts = lowerDomain.split('.');
            for (let i = 1; i < parts.length; i++) {
                const parentDomain = parts.slice(i).join('.');
                if (blockedDomains.has(parentDomain)) {
                    return true;
                }
            }
        }
        
        return false;
    }
}