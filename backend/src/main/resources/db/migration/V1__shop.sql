create table member (
 id uuid primary key, space uuid not null, name varchar(80) not null,
 email varchar(180) not null unique, hash varchar(100), role varchar(16) not null
 check (role in ('CUSTOMER','STAFF','ADMIN'))
);
create table product (
 id uuid primary key, space uuid not null, sku varchar(24) not null, name varchar(80) not null,
 category varchar(40) not null, description varchar(350) not null,
 price numeric(12,2) not null check(price>0), units int not null check(units>=0),
 threshold int not null check(threshold>=0), photo int not null check(photo between 0 and 8),
 listed boolean not null, revision bigint not null, unique(space,sku)
);
create table customer (
 id uuid primary key,space uuid not null,name varchar(80) not null,email varchar(180) not null,
 address varchar(240) not null, revision bigint not null,unique(space,email)
);
create sequence sales_ref start with 10401;
create table sale (
 id uuid primary key, space uuid not null, owner_id uuid not null references member, customer_id uuid not null references customer,
 ref bigint not null unique, request_id uuid not null, request_body text not null, buyer varchar(80) not null,
 address varchar(240) not null, email varchar(180) not null, total numeric(14,2) not null check(total>0),
 status varchar(16) not null check(status in ('PAID','PACKING','SHIPPED','DELIVERED','CANCELLED')),
 payment varchar(16) not null check(payment in ('CAPTURED','REFUNDED')),
 placed timestamptz not null, unique(owner_id,request_id),
 check((payment='REFUNDED')=(status='CANCELLED'))
);
create index recent_sales on sale(space,placed desc);
create index my_orders on sale(owner_id,placed desc);
create table sale_item (
 sale_id uuid references sale, product_id uuid references product, name varchar(80) not null, photo int not null,
 price numeric(12,2) not null check(price>0), quantity int not null check(quantity>0), primary key(sale_id,product_id)
);
create table shop_event (
 id uuid primary key, space uuid not null, actor uuid references member, sale_id uuid references sale,
 product_id uuid references product, kind varchar(48) not null, detail varchar(300) not null,
 delta int not null, happened timestamptz not null
);
create index event_feed on shop_event(space,happened desc);
create index order_events on shop_event(sale_id,happened);

