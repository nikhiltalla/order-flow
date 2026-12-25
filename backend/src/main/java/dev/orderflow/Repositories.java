package dev.orderflow;

import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.*;

interface Members extends JpaRepository<Member, UUID> {
  Optional<Member> findByEmail(String email);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select m from Member m where m.id=:id")
  Optional<Member> lock(UUID id);

  Optional<Member> findBySpaceAndRole(UUID space, String role);
}

interface Products extends JpaRepository<Product, UUID> {
  List<Product> findBySpaceOrderBySku(UUID space);
  boolean existsBySpace(UUID space);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query(
    "select p from Product p where p.space=:space and p.id in :ids order by p.id"
  )
  List<Product> lock(UUID space, Collection<UUID> ids);
}

interface Customers extends JpaRepository<Customer, UUID> {
  List<Customer> findBySpaceOrderByName(UUID space);
  Optional<Customer> findBySpaceAndEmail(UUID space, String email);
}

interface Sales extends JpaRepository<Sale, UUID> {
  @Query(value = "select nextval('sales_ref')", nativeQuery = true)
  long nextRef();

  @EntityGraph(attributePaths = "items")
  List<Sale> findBySpaceOrderByPlacedDesc(UUID space);

  @EntityGraph(attributePaths = "items")
  List<Sale> findByOwnerIdOrderByPlacedDesc(UUID ownerId);

  Optional<Sale> findByOwnerIdAndRequestId(UUID owner, UUID request);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select s from Sale s where s.space=:space and s.id=:id")
  Optional<Sale> lock(UUID space, UUID id);
}

interface Events extends JpaRepository<ShopEvent, UUID> {
  List<ShopEvent> findTop150BySpaceOrderByHappenedDesc(UUID space);
  List<ShopEvent> findBySaleIdOrderByHappened(UUID sale);
}
