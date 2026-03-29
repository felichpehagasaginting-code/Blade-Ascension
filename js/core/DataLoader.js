/**
 * DataLoader.js
 * Bertanggung jawab untuk memuat data JSON eksternal (senjata, item, dsb)
 */
export class DataLoader {
    constructor() {
        this.weapons = [];
        this.armors = [];
        this.isLoaded = false;
    }

    async loadAllData() {
        try {
            const [weaponRes, armorRes] = await Promise.all([
                fetch('./js/data/weapon_database.json'),
                fetch('./js/data/armor_database.json')
            ]);
            
            const weaponData = await weaponRes.json();
            const armorData = await armorRes.json();
            
            this.weapons = weaponData.weapons;
            this.armors = armorData.armors || [];
            
            this.isLoaded = true;
            console.log("[DEBUG] Databases Loaded:", this.weapons.length, "weapons |", this.armors.length, "armors");
        } catch (error) {
            console.error("[ERROR] Failed to load databases:", error);
        }
    }

    getWeaponById(id) {
        return this.weapons.find(w => w.id === id);
    }

    getArmorById(id) {
        return this.armors.find(a => a.id === id);
    }

    getWeaponsByType(type) {
        return this.weapons.filter(w => w.type === type);
    }

    getRandomWeapon() {
        const randomIndex = Math.floor(Math.random() * this.weapons.length);
        return this.weapons[randomIndex];
    }
    
    getRandomArmor() {
        if(this.armors.length === 0) return null;
        const randomIndex = Math.floor(Math.random() * this.armors.length);
        return this.armors[randomIndex];
    }
}

// Singleton instance
export const dataLoader = new DataLoader();
